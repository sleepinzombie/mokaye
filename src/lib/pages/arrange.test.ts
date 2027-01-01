/**
 * @file Tests for reading a page's place from the device and writing the changes that placing pages makes, on a fake
 * IndexedDB.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { getFile, saveDownloadedBatch } from "@/lib/store/files";

import { readArrangement, unpublishedParents, writeOrders } from "./arrange";
import { savePage } from "./save-page";

/**
 * Makes a page's text.
 * @param title - Its title, which is also its id.
 * @param parent - Its parent's id.
 * @returns The text.
 */
const page = (title: string, parent = ""): string =>
  `---\nid: ${title}\ntitle: ${title}\n${parent && `parent: ${parent}\n`}---\n\nText.\n`;

/**
 * Stores a page that was never on GitHub.
 * @param title - Its title.
 * @param parent - Its parent's id.
 * @returns What was stored.
 */
const write = (title: string, parent = "") =>
  savePage(db, { path: `pages/${title}.md`, loaded: "", edited: page(title, parent) });

let db: MokayeDatabase;

beforeEach(() => {
  db = createDatabase(`test-${Math.random()}`);
});

afterEach(async () => {
  await db.delete();
});

describe("readArrangement", () => {
  it("gives the place of a stored page, and nothing for a page that is not stored", async () => {
    await write("a");
    await write("b", "a");

    expect(await readArrangement(db, "pages/b.md")).toMatchObject({ id: "b", parent: "a", at: 0 });
    expect(await readArrangement(db, "pages/missing.md")).toBeNull();
  });
});

describe("writeOrders", () => {
  it("sets the key and leaves the rest of the page, as a change to publish", async () => {
    await saveDownloadedBatch(db, [{ path: "pages/a.md", text: page("a"), blobId: "1" }]);
    await writeOrders(db, new Map([["pages/a.md", "a1"]]));

    const file = await getFile(db, "pages/a.md");
    expect(file?.content).toBe("---\nid: a\ntitle: a\norder: a1\n---\n\nText.\n");
    expect(file?.dirty).toBe(true);
  });
});

describe("unpublishedParents", () => {
  it("lists the pages above that GitHub never had, the nearest first", async () => {
    await saveDownloadedBatch(db, [{ path: "pages/a.md", text: page("a"), blobId: "1" }]);
    await write("b", "a");
    await write("c", "b");
    await write("d", "c");

    expect(await unpublishedParents(db, "pages/d.md")).toEqual(["pages/c.md", "pages/b.md"]);
    expect(await unpublishedParents(db, "pages/b.md")).toEqual([]);
  });

  it("ends on pages that sit under each other", async () => {
    await write("a", "b");
    await write("b", "a");

    expect(await unpublishedParents(db, "pages/a.md")).toEqual(["pages/b.md"]);
  });
});
