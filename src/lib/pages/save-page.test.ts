/**
 * @file Tests for saving an edit, on a fake IndexedDB: only what was edited changes, an undone edit leaves
 * nothing to send, and an edit to a page that changed in the meantime keeps both.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { addFile, deleteFile, getFile, saveDownloadedBatch } from "@/lib/store/files";

import { savePage } from "./save-page";
import { pageTimestamp } from "./timestamp";

const PATH = "pages/plan--k3f9x2a7qd.md";
const NOW = new Date("2026-12-13T08:00:00Z");
const PAGE = `---
title: Plan   # working title
updated: 2026-12-12T09:14:02+04:00
---

First line.

Second line.

Third line.
`;

let db: MokayeDatabase;

beforeEach(async () => {
  db = createDatabase(`test-${Math.random()}`);
  await saveDownloadedBatch(db, [{ path: PATH, text: PAGE, blobId: "1" }]);
});

afterEach(async () => {
  await db.delete();
});

/**
 * Saves an edit of the test page.
 * @param loaded - The page the editor opened.
 * @param edited - The page now.
 * @returns What was stored.
 */
const save = (loaded: string, edited: string) => savePage(db, { path: PATH, loaded, edited }, NOW);

/**
 * Writes the time of the save into a page, as saving does.
 * @param text - The page.
 * @returns The page with its `updated` time changed.
 */
const stamped = (text: string): string =>
  text.replace("2026-12-12T09:14:02+04:00", pageTimestamp(NOW));

describe("savePage", () => {
  it("changes only the edited text and the time, and keeps GitHub's version as the base", async () => {
    const edited = PAGE.replace("First", "1st");
    expect(await save(PAGE, edited)).toEqual({
      content: stamped(edited),
      merged: false,
      conflicts: 0,
    });
    expect(await getFile(db, PATH)).toMatchObject({
      content: stamped(edited),
      base: PAGE,
      blobId: "1",
      dirty: true,
    });
  });

  it("leaves the file clean when the edit is undone completely", async () => {
    const { content } = await save(PAGE, PAGE.replace("First", "1st"));
    await save(content, content.replace("1st", "First"));
    expect(await getFile(db, PATH)).toMatchObject({ content: PAGE, dirty: false });
  });

  it("writes nothing when nothing was edited", async () => {
    await save(PAGE, PAGE);
    expect(await getFile(db, PATH)).toMatchObject({ content: PAGE, dirty: false });
  });

  it("adds no front matter to a page that has none", async () => {
    await saveDownloadedBatch(db, [{ path: "pages/a.md", text: "a\n", blobId: "2" }]);
    await savePage(db, { path: "pages/a.md", loaded: "a\n", edited: "b\n" }, NOW);
    expect((await getFile(db, "pages/a.md"))?.content).toBe("b\n");
  });

  it("keeps the edits of two tabs that opened the same page", async () => {
    await save(PAGE, PAGE.replace("First", "1st"));
    const second = await save(PAGE, PAGE.replace("Third", "3rd").replace("Plan ", "Trip "));
    const both = PAGE.replace("First", "1st").replace("Third", "3rd").replace("Plan ", "Trip ");
    expect(second).toEqual({ content: stamped(both), merged: true, conflicts: 0 });
  });

  it("keeps both versions when two tabs change the same words", async () => {
    await save(PAGE, PAGE.replace("Second line.", "From one tab."));
    const second = await save(PAGE, PAGE.replace("Second line.", "From another."));
    expect(second.conflicts).toBe(1);
    expect(second.content).toContain("From one tab.");
    expect(second.content).toContain("From another.");
  });

  it("drops nothing when the front matter cannot be read", async () => {
    const broken = PAGE.replace("title: Plan", "title: [Plan");
    await save(PAGE, broken.replace("First", "1st"));
    const { content } = await save(PAGE, PAGE.replace("Third", "3rd").replace("Plan ", "Trip "));
    for (const text of ["[Plan", "Trip", "1st", "3rd"]) expect(content).toContain(text);
  });

  it("keeps an edit to a page that was deleted in the meantime", async () => {
    await deleteFile(db, PATH);
    const edited = PAGE.replace("First", "1st");
    await save(PAGE, edited);
    expect(await getFile(db, PATH)).toMatchObject({ content: stamped(edited), base: PAGE });
  });

  it("keeps a new page unsent however it is edited", async () => {
    await addFile(db, "pages/new.md", "a\n");
    await savePage(db, { path: "pages/new.md", loaded: "a\n", edited: "b\n" }, NOW);
    expect(await getFile(db, "pages/new.md")).toMatchObject({
      content: "b\n",
      base: null,
      blobId: null,
      dirty: true,
    });
  });
});
