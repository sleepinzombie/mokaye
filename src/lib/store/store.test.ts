/**
 * @file Tests for the local store, on a fake IndexedDB: a saved file reads back unchanged, a download
 * keeps unsent edits, settings round-trip, and the device wipe removes the database.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { wipeDevice } from "@/lib/auth/wipe-device";

import { createDatabase, type MokayeDatabase } from "./db";
import { countFiles, getFile, saveDownloadedBatch } from "./files";
import { clearRepository, getMeta, setMeta } from "./meta";

let db: MokayeDatabase;

beforeEach(() => {
  db = createDatabase(`test-${Math.random()}`);
});

afterEach(async () => {
  await db.delete();
});

describe("files", () => {
  it("reads a saved file back unchanged, with content and base the same and not dirty", async () => {
    const text = "---\nid: a1\n---\n\nHello, wörld ✓\n";
    await saveDownloadedBatch(db, [{ path: "pages/a--a1.md", text, blobId: "abc" }]);
    expect(await getFile(db, "pages/a--a1.md")).toEqual({
      path: "pages/a--a1.md",
      content: text,
      base: text,
      dirty: false,
      blobId: "abc",
    });
  });

  it("keeps a file that has unsent edits when the same path is downloaded again", async () => {
    await saveDownloadedBatch(db, [{ path: "a.md", text: "old", blobId: "1" }]);
    await db.files.update("a.md", { content: "edited", dirty: true });
    const written = await saveDownloadedBatch(db, [
      { path: "a.md", text: "new", blobId: "2" },
      { path: "b.md", text: "b", blobId: "3" },
    ]);
    expect(written).toBe(1);
    expect((await getFile(db, "a.md"))?.content).toBe("edited");
    expect(await countFiles(db)).toBe(2);
  });

  it("replaces a clean file with the newer download", async () => {
    await saveDownloadedBatch(db, [{ path: "a.md", text: "old", blobId: "1" }]);
    await saveDownloadedBatch(db, [{ path: "a.md", text: "new", blobId: "2" }]);
    expect(await getFile(db, "a.md")).toMatchObject({ content: "new", base: "new", blobId: "2" });
  });
});

describe("meta", () => {
  it("round-trips settings and reports one that was never set as undefined", async () => {
    await setMeta(db, "repo", { owner: "me", name: "notes" });
    await setMeta(db, "headOid", "deadbeef");
    expect(await getMeta(db, "repo")).toEqual({ owner: "me", name: "notes" });
    expect(await getMeta(db, "headOid")).toBe("deadbeef");
    expect(await getMeta(db, "branch")).toBeUndefined();
  });

  it("clears the repository's files and settings together", async () => {
    await saveDownloadedBatch(db, [{ path: "a.md", text: "a", blobId: "1" }]);
    await setMeta(db, "branch", "main");
    await clearRepository(db);
    expect(await countFiles(db)).toBe(0);
    expect(await getMeta(db, "branch")).toBeUndefined();
  });
});

describe("device wipe", () => {
  it("removes the database and everything in it", async () => {
    const name = `wipe-${Math.random()}`;
    const wiped = createDatabase(name);
    await saveDownloadedBatch(wiped, [{ path: "a.md", text: "a", blobId: "1" }]);
    wiped.close();
    expect((await indexedDB.databases()).some((entry) => entry.name === name)).toBe(true);
    await wipeDevice({ indexedDB });
    await new Promise((done) => setTimeout(done, 50));
    expect((await indexedDB.databases()).some((entry) => entry.name === name)).toBe(false);
  });
});
