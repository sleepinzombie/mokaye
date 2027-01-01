/**
 * @file Tests for an open page, on a fake IndexedDB: it saves after a pause or at once when asked, carries over what is
 * typed during a save, and shows a change made elsewhere without losing what is on screen.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { conflictsIn } from "@/lib/merge/settle-conflict";
import { getFile, saveDownloadedBatch } from "@/lib/store/files";

import {
  attachEditor,
  editPage,
  editTitle,
  flushSession,
  noteEdit,
  openSession,
  refreshSession,
  SAVE_DELAY,
  setInPage,
  settleInPage,
  unsavedEdit,
} from "./page-session";
import { splitPage } from "./front-matter";
import { savePage } from "./save-page";

const PATH = "pages/plan--k3f9x2a7qd.md";
const PAGE = "---\ntitle: Plan\n---\n\nFirst line.\n\nSecond line.\n";

let db: MokayeDatabase;

beforeEach(async () => {
  db = createDatabase(`test-${Math.random()}`);
  await saveDownloadedBatch(db, [{ path: PATH, text: PAGE, blobId: "1" }]);
});

afterEach(async () => {
  await db.delete();
});

/**
 * Opens the test page in a session with a stand-in editor, whose text a test changes by assigning `body`.
 * @returns The session, the editor and the events that were called.
 */
const open = () => {
  const events = { onReplace: vi.fn(), onSaved: vi.fn() };
  const session = openSession(db, { path: PATH, content: PAGE }, events);
  const screen = { body: splitPage(PAGE).body };
  /**
   * Gives the text the editor shows.
   * @returns The text.
   */
  const read = (): string => screen.body;
  /**
   * Changes what the editor shows.
   * @param body - The text.
   * @returns That it holds it.
   */
  const show = (body: string): boolean => {
    screen.body = body;
    return true;
  };
  attachEditor(session, { read, show });
  return { session, screen, events };
};

/**
 * Reads the stored text of the test page.
 * @returns The text.
 */
const stored = async () => (await getFile(db, PATH))?.content;

describe("page session", () => {
  it("saves shortly after the last edit", async () => {
    const { session, screen, events } = open();
    screen.body = screen.body.replace("First", "1st");
    noteEdit(session);
    expect(await stored()).toBe(PAGE);
    await vi.waitFor(
      () => expect(events.onSaved).toHaveBeenCalledWith(true, expect.any(String)),
      SAVE_DELAY * 5,
    );
    expect(await stored()).toBe(PAGE.replace("First", "1st"));
    expect(events.onReplace).not.toHaveBeenCalled();
  });

  it("saves at once what the editor has not reported yet", async () => {
    const { session, screen } = open();
    screen.body = screen.body.replace("First", "1st");
    await flushSession(session);
    expect(await stored()).toBe(PAGE.replace("First", "1st"));
    expect(unsavedEdit(session)).toBeNull();
  });

  it("stores what is typed while a save is under way", async () => {
    const { session, screen } = open();
    screen.body = screen.body.replace("First", "1st");
    const saving = flushSession(session);
    screen.body = screen.body.replace("Second", "2nd");
    await saving;
    expect(await stored()).toBe(PAGE.replace("First", "1st").replace("Second", "2nd"));
  });

  it("keeps the title and the text when both change", async () => {
    const { session, screen } = open();
    screen.body = screen.body.replace("First", "1st");
    expect(editTitle(session, "Trip")).toBe(true);
    await flushSession(session);
    expect(await stored()).toBe(PAGE.replace("Plan", "Trip").replace("First", "1st"));
  });

  it("merges another tab's change into the screen, with what was typed meanwhile", async () => {
    const { session, screen, events } = open();
    await savePage(db, { path: PATH, loaded: PAGE, edited: PAGE.replace("Second", "2nd") });
    screen.body = screen.body.replace("First", "1st");
    const saving = flushSession(session);
    screen.body = screen.body.replace("1st", "Very 1st");
    await saving;
    const both = PAGE.replace("First", "Very 1st").replace("Second", "2nd");
    expect(await stored()).toBe(both);
    expect(screen.body).toBe(splitPage(both).body);
    expect(events.onReplace).toHaveBeenCalled();
  });

  it("shows another tab's change when nothing waits here, and leaves an unsaved edit alone", async () => {
    const { session, screen } = open();
    const other = PAGE.replace("Second", "2nd");
    await savePage(db, { path: PATH, loaded: PAGE, edited: other });
    screen.body = screen.body.replace("First", "1st");
    await refreshSession(session);
    expect(screen.body).toContain("1st");
    expect(screen.body).toContain("Second");
    screen.body = splitPage(PAGE).body;
    await refreshSession(session);
    expect(screen.body).toBe(splitPage(other).body);
  });

  it("keeps the text and says so when it cannot be stored, and stores it on the next try", async () => {
    const { session, events } = open();
    const put = vi.spyOn(db.files, "put").mockRejectedValueOnce(new Error("full"));
    editPage(session, PAGE.replace("First", "1st"));
    attachEditor(session, null);
    editPage(session, PAGE.replace("First", "1st"));
    await flushSession(session);
    expect(events.onSaved).toHaveBeenCalledWith(false, expect.any(String));
    expect(unsavedEdit(session)?.edited).toContain("1st");
    put.mockRestore();
    await flushSession(session);
    expect(await stored()).toContain("1st");
  });
});

describe("setting a key the screen has no field for", () => {
  it("stores it with what was typed, and leaves the editor as it is", async () => {
    const { session, screen, events } = open();
    screen.body = screen.body.replace("First", "1st");
    setInPage(session, "parent", "abc");
    await flushSession(session);

    expect(await stored()).toContain("parent: abc\n");
    expect(await stored()).toContain("1st line.");
    expect(events.onReplace).toHaveBeenCalledWith(expect.stringContaining("parent: abc"), true);
  });

  it("does not add a key only to empty it", async () => {
    const { session } = open();
    setInPage(session, "order", "");
    await flushSession(session);

    expect(await stored()).toBe(PAGE);
  });
});

describe("settling a conflict", () => {
  const BODY =
    '\nFirst line.\n\n<!-- mokaye:conflict device="A" at="1" -->\nMine.\n<!-- mokaye:conflict-other device="B" at="2" -->\nTheirs.\n<!-- mokaye:conflict-end -->\n';

  it("keeps the chosen version on screen and on the device", async () => {
    const { session, screen } = open();
    screen.body = BODY;
    const [shown] = conflictsIn(BODY);
    settleInPage(session, shown!, 0, 1);
    expect(screen.body).toBe("\nFirst line.\n\nTheirs.\n");
    await flushSession(session);
    expect(await stored()).toContain("First line.\n\nTheirs.\n");
    expect(await stored()).not.toContain("mokaye:");
  });

  it("does nothing when the conflict changed after it was shown", () => {
    const { session, screen } = open();
    screen.body = BODY;
    const [shown] = conflictsIn(BODY);
    screen.body = BODY.replace("Theirs.", "Theirs, edited.");
    settleInPage(session, shown!, 0, 1);
    expect(screen.body).toContain("mokaye:conflict ");
    expect(screen.body).toContain("Theirs, edited.");
  });
});

describe("an editor that cannot take a text", () => {
  it("is let go, so what it holds is never saved", async () => {
    const { session, events } = open();
    // It still holds the old text after being given the new one.
    const read = vi.fn().mockReturnValue(splitPage(PAGE).body);
    attachEditor(session, { read, show: vi.fn().mockReturnValue(false) });
    const next = PAGE.replace("First", "New");
    await saveDownloadedBatch(db, [{ path: PATH, text: next, blobId: "2" }]);
    await refreshSession(session);
    expect(events.onReplace).toHaveBeenLastCalledWith(next, false);
    expect(unsavedEdit(session)).toBeNull();
    await flushSession(session);
    expect(await stored()).toBe(next);
  });
});

describe("an editor that has been stopped", () => {
  it("is not read, so nothing empty is saved over the page", async () => {
    const { session } = open();
    attachEditor(session, { read: vi.fn().mockReturnValue(null), show: vi.fn() });
    attachEditor(session, null);
    expect(unsavedEdit(session)).toBeNull();
    await flushSession(session);
    expect(await stored()).toBe(PAGE);
  });
});
