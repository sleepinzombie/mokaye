/**
 * @file Tests for the edit a closing tab leaves in local storage: the next visit stores it once and forgets it.
 */

import "fake-indexeddb/auto";

import { expect, it } from "vitest";

import { createDatabase } from "@/lib/store/db";
import { getFile, saveDownloadedBatch } from "@/lib/store/files";
import { textStorage } from "@/test/text-storage";

import { savePage } from "./save-page";
import { keepUnsaved, recoverUnsaved } from "./unsaved";

it("stores what closed tabs left, even when one was stored after all, and skips what it cannot read", async () => {
  const db = createDatabase(`test-${Math.random()}`);
  const storage = textStorage({ other: "x", "mokaye:unsaved:broken": "{" });
  await saveDownloadedBatch(db, [{ path: "pages/a.md", text: "one\n\ntwo\n", blobId: "1" }]);
  const first = { path: "pages/a.md", loaded: "one\n\ntwo\n", edited: "one!\n\ntwo\n" };
  keepUnsaved(storage, "tab-1", first);
  keepUnsaved(storage, "tab-2", { ...first, edited: "one\n\ntwo!\n" });
  await savePage(db, first);
  await recoverUnsaved(db, storage);
  expect((await getFile(db, "pages/a.md"))?.content).toBe("one!\n\ntwo!\n");
  expect([...storage.map.keys()]).toEqual(["other"]);
  await db.delete();
});
