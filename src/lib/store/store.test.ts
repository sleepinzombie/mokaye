/**
 * @file Tests for the local store, on a fake IndexedDB: a saved file reads back unchanged, a download
 * keeps unsent edits, a file can be new or deleted, a version 1 database upgrades with nothing lost, settings round-trip, and the device wipe removes the database.
 */

import "fake-indexeddb/auto";

import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { wipeDevice } from "@/lib/auth/wipe-device";

import { createDatabase, type MokayeDatabase } from "./db";
import { addFile, countFiles, deleteFile, getFile, saveDownloadedBatch } from "./files";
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
      sent: [],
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

describe("new and deleted files", () => {
  it("never replaces a file with a new one at the same path", async () => {
    await saveDownloadedBatch(db, [{ path: "a.md", text: "old", blobId: "1" }]);
    await expect(addFile(db, "a.md", "new")).rejects.toThrow();
    expect((await getFile(db, "a.md"))?.content).toBe("old");
  });

  it("remembers the delete of a file GitHub has, and a later download does not bring it back", async () => {
    await saveDownloadedBatch(db, [{ path: "a.md", text: "old", blobId: "1" }]);
    await deleteFile(db, "a.md");
    await saveDownloadedBatch(db, [{ path: "a.md", text: "new", blobId: "2" }]);
    expect(await getFile(db, "a.md")).toMatchObject({ content: null, base: "old", dirty: true });
    expect(await countFiles(db)).toBe(0);
  });

  it("removes a file GitHub never had, unless it may have been sent", async () => {
    await addFile(db, "new.md", "a");
    await addFile(db, "sent.md", "a");
    await db.files.update("sent.md", { sent: ["a"] });
    await deleteFile(db, "new.md");
    await deleteFile(db, "sent.md");
    expect(await getFile(db, "new.md")).toBeUndefined();
    expect(await getFile(db, "sent.md")).toMatchObject({ content: null, sent: ["a"] });
  });
});

describe("upgrade from version 1", () => {
  it("keeps every file and setting, unsent edits included", async () => {
    const name = `upgrade-${Math.random()}`;
    const files = [
      { path: "clean.md", content: "a", base: "a", dirty: false, blobId: "1" },
      { path: "edited.md", content: "b2", base: "b", dirty: true, blobId: "2" },
    ];
    const old = new Dexie(name);
    old.version(1).stores({ files: "path", meta: "key" });
    await old.table("files").bulkAdd(files);
    await old.table("meta").add({ key: "headOid", value: "deadbeef" });
    old.close();

    const upgraded = createDatabase(name);
    expect(await upgraded.files.toArray()).toEqual(
      files.map((file) => ({
        ...file,
        sent: [],
        // A file that already waited is counted as waiting from now.
        ...(file.dirty ? { since: expect.any(Number) as number } : {}),
      })),
    );
    expect(await getMeta(upgraded, "headOid")).toBe("deadbeef");
    await upgraded.delete();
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
