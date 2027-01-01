/**
 * @file Tests for reading the Library from the device, on a fake IndexedDB.
 */

import "fake-indexeddb/auto";

import { afterEach, describe, expect, it } from "vitest";

import { createDatabase } from "@/lib/store/db";
import { saveDownloadedBatch } from "@/lib/store/files";

import { readLibrary } from "./read-library";

const db = createDatabase("read-library");

afterEach(async () => {
  await db.delete();
});

describe("readLibrary", () => {
  it("lists the favourites in the order they were added, flat, leaving out pages that are gone", async () => {
    await saveDownloadedBatch(db, [
      { path: ".mokaye/workspace.yml", text: "favourites: [b, gone, a, b]\n", blobId: "1" },
      { path: "pages/a.md", text: "---\nid: a\ntitle: A\n---\n", blobId: "2" },
      { path: "pages/b.md", text: "---\nid: b\ntitle: B\nparent: a\n---\n", blobId: "3" },
    ]);

    const { favourites } = await readLibrary(db);

    expect(favourites.map(({ id, children }) => [id, children])).toEqual([
      ["b", []],
      ["a", []],
    ]);
  });
});
