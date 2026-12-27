/**
 * @file Tests for finding a page by the id in its address, whether or not its file is named after it.
 */

import "fake-indexeddb/auto";

import { expect, it } from "vitest";

import { createDatabase } from "@/lib/store/db";
import { deleteFile, saveDownloadedBatch } from "@/lib/store/files";

import { findPage } from "./find-page";
import { listPages } from "./list-pages";

it("finds every page the list shows, and nothing for a deleted page or an unknown id", async () => {
  const db = createDatabase(`test-${Math.random()}`);
  const text = "---\nid: k3f9x2a7qd\n---\n";
  await saveDownloadedBatch(db, [
    { path: "pages/plan--k3f9x2a7qd.md", text, blobId: "1" },
    { path: "pages/copy.md", text, blobId: "2" },
    { path: "pages/by hand.md", text: "x", blobId: "3" },
    { path: "pages/gone--a1b2c3d4e5.md", text: "---\nid: a1b2c3d4e5\n---\n", blobId: "4" },
  ]);
  await deleteFile(db, "pages/gone--a1b2c3d4e5.md");
  const pages = listPages(await db.files.toArray());
  expect(pages).toHaveLength(3);
  for (const page of pages) expect((await findPage(db, page.id))?.path).toBe(page.path);
  expect(await findPage(db, "a1b2c3d4e5")).toBeNull();
  expect(await findPage(db, "unknown000")).toBeNull();
  await db.delete();
});
