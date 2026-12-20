/**
 * @file Tests for disconnecting this device from its repository.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { saveDownloadedBatch } from "@/lib/store/files";
import { getMeta, setMeta } from "@/lib/store/meta";

import { disconnectRepo } from "./disconnect";
import { readFollowedRepo, rememberRepo } from "./remembered";

let db: MokayeDatabase;

beforeEach(async () => {
  db = createDatabase(`test-${Math.random()}`);
  await rememberRepo(db, { owner: "me", name: "notes" }, "main", 1);
  await setMeta(db, "headOid", "abc");
  await saveDownloadedBatch(db, [
    { path: "a.md", text: "a", blobId: "1" },
    { path: "b.md", text: "b", blobId: "2" },
  ]);
});

afterEach(async () => {
  await db.delete();
});

describe("disconnectRepo", () => {
  it("removes the files and settings and asks to choose a repository next time", async () => {
    expect(await disconnectRepo(db)).toEqual({ disconnected: true });
    expect(await db.files.count()).toBe(0);
    expect(await readFollowedRepo(db)).toBeNull();
    expect(await getMeta(db, "choosing")).toBe(true);
  });

  it("refuses, and removes nothing, while a file has unsent changes", async () => {
    await db.files.update("a.md", { content: "edited", dirty: true });
    expect(await disconnectRepo(db)).toEqual({ disconnected: false, unsent: 1 });
    expect(await db.files.count()).toBe(2);
    expect(await readFollowedRepo(db)).toMatchObject({ owner: "me", pulled: true });
    expect(await getMeta(db, "choosing")).toBeUndefined();
  });
});
