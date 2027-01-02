/**
 * @file Tests for capturing a note into today's journal and undoing it, on a fake IndexedDB.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { getFile, saveDownloadedBatch } from "@/lib/store/files";

import { capture, captureToInbox, undoCapture } from "./capture";
import { openDay } from "./journal";
import { trackSession } from "./open-sessions";
import { editPage, openSession } from "./page-session";

const NOW = new Date(2027, 0, 1, 14, 5);
const PATH = "journal/2027/2027-01-01.md";

let db: MokayeDatabase;

beforeEach(() => {
  db = createDatabase(`capture-${Math.random()}`);
});

afterEach(async () => {
  await db.delete();
});

/**
 * Reads the body of today's journal.
 * @returns It, or `undefined` when there is no file.
 */
const body = async (): Promise<string | undefined> =>
  (await getFile(db, PATH))?.content?.split("---\n")[2];

describe("capture", () => {
  it("starts the day with the note under the time, and adds the next ones below", async () => {
    await capture(db, "  Buy oat milk  ", NOW);
    expect(await body()).toBe("\n**14:05** Buy oat milk\n");

    await capture(db, "Two\nlines", NOW);
    expect(await body()).toBe("\n**14:05** Buy oat milk\n\n**14:05**\n\nTwo\nlines\n");
  });

  it("keeps what was typed in the open day and not saved yet, without a conflict", async () => {
    const page = await openDay(db, NOW, NOW);
    const events = { onReplace: vi.fn(), onSaved: vi.fn() };
    const session = openSession(db, page, events);
    const forget = trackSession(session);
    editPage(session, `${page.content}Typed by hand.\n`);

    await capture(db, "Captured.", NOW);
    forget();

    expect(await body()).toBe("\nTyped by hand.\n\n**14:05** Captured.\n");
    const [shown] = events.onReplace.mock.lastCall!;
    expect(shown).toContain("**14:05** Captured.");
    expect(shown).toContain("Typed by hand.");
  });
});

describe("captureToInbox", () => {
  it("is undone without a trace, unless the note was changed since", async () => {
    const added = await captureToInbox(db, "Oops", NOW);
    await undoCapture(db, added, NOW);
    expect(await db.files.count()).toBe(0);

    const kept = await captureToInbox(db, "Draft", NOW);
    await db.files.update(kept.path, { content: `${kept.content}More.\n` });
    await undoCapture(db, kept, NOW);
    expect(await db.files.count()).toBe(1);
  });
});

describe("undoCapture", () => {
  it("leaves no file when the note was all the day held", async () => {
    await undoCapture(db, await capture(db, "Oops", NOW), NOW);
    expect(await getFile(db, PATH)).toBeUndefined();
  });

  it("leaves a published day as GitHub has it", async () => {
    const text = "---\ncreated: 2027-01-01T08:00:00+04:00\n---\n\nSent.\n";
    await saveDownloadedBatch(db, [{ path: PATH, text, blobId: "1" }]);
    await undoCapture(db, await capture(db, "Oops", NOW), NOW);

    expect(await getFile(db, PATH)).toMatchObject({ content: text, dirty: false });
  });

  it("takes out only the note when more was captured since", async () => {
    const first = await capture(db, "First", NOW);
    await capture(db, "Second", NOW);
    await undoCapture(db, first, NOW);

    expect(await body()).toBe("\n**14:05** Second\n");
  });
});
