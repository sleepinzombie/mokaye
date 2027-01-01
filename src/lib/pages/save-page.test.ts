/**
 * @file Tests for saving an edit, on a fake IndexedDB: only what was edited changes, an undone edit leaves
 * nothing to send, and an edit to a page that changed in the meantime keeps both.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { addFile, deleteFile, getFile, saveDownloadedBatch } from "@/lib/store/files";

import { createPage } from "./create-page";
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
      path: PATH,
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
    expect(second).toEqual({ path: PATH, content: stamped(both), merged: true, conflicts: 0 });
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

  it("names a new page after its title until it may be on GitHub", async () => {
    const page = createPage("", NOW, "a1b2c3d4e5");
    const draft = page.content;
    const first = await savePage(db, { path: page.path, loaded: draft, edited: draft + "x" }, NOW);
    expect(first.path).toBe("pages/untitled--a1b2c3d4e5.md");
    const titled = first.content.replace('title: ""', "title: Trip");
    const second = await savePage(db, { ...first, loaded: first.content, edited: titled }, NOW);
    expect(second.path).toBe("pages/trip--a1b2c3d4e5.md");
    expect(await getFile(db, first.path)).toBeUndefined();

    // Another tab still knows the page by its first path.
    const other = { path: first.path, loaded: second.content, edited: second.content + "y" };
    const third = await savePage(db, other, NOW);
    expect(third.path).toBe(second.path);

    await db.files.update(third.path, { sent: [third.content] });
    const renamed = third.content.replace("Trip", "Journey");
    const last = await savePage(db, { ...third, loaded: third.content, edited: renamed }, NOW);
    expect(last.path).toBe(second.path);
    expect(await db.files.count()).toBe(2);
  });
});

describe("savePage on a journal day GitHub never had", () => {
  const day = "journal/2027/2027-01-01.md";
  const start =
    "---\ncreated: 2026-12-13T12:00:00+04:00\nupdated: 2026-12-13T12:00:00+04:00\n---\n\n";

  /**
   * Writes a day and then changes it again, as typing and erasing does.
   * @param text - What the day holds in the end, after its front matter.
   * @returns The stored row.
   */
  const typeThenLeave = async (text: string) => {
    const typed = await savePage(db, { path: day, loaded: start, edited: `${start}Typed.\n` }, NOW);
    const edited = typed.content.replace("Typed.\n", text);
    await savePage(db, { path: day, loaded: typed.content, edited }, NOW);
    return getFile(db, day);
  };

  it.each(["", "\n", "<br />\n"])("leaves no file when it is blank again (%j)", async (text) => {
    expect(await typeThenLeave(text)).toBeUndefined();
  });

  it("keeps a day that still holds something, and one with a detail added by hand", async () => {
    expect(await typeThenLeave("- \n")).toBeDefined();
    const mood = start.replace("---\n\n", "mood: fine\n---\n\n");
    await savePage(db, { path: day, loaded: start, edited: mood }, NOW);
    expect(await getFile(db, day)).toBeDefined();
  });

  it("keeps an erased day that GitHub has, as a change to send", async () => {
    await saveDownloadedBatch(db, [{ path: day, text: `${start}Sent.\n`, blobId: "2" }]);
    await savePage(db, { path: day, loaded: `${start}Sent.\n`, edited: start }, NOW);
    expect(await getFile(db, day)).toMatchObject({ dirty: true });
  });
});
