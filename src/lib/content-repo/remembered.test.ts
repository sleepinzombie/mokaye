/**
 * @file Tests for remembering the chosen repository in the local database.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { getMeta, setMeta } from "@/lib/store/meta";

import { readFollowedRepo, readRememberedRepo, rememberRepo } from "./remembered";

let db: MokayeDatabase;

beforeEach(() => {
  db = createDatabase(`test-${Math.random()}`);
});

afterEach(async () => {
  await db.delete();
});

/**
 * Rejects like a database that cannot be read.
 * @returns A rejected promise.
 */
const unreadable = () => Promise.reject(new Error("blocked"));

describe("remembered repository", () => {
  it("reads nothing before a choice is made", async () => {
    expect(await readRememberedRepo(db)).toBeNull();
  });

  it("stores the repository with its branch and format and reads it back", async () => {
    await rememberRepo(db, { owner: "me", name: "notes" }, "main", 1);
    expect(await readRememberedRepo(db)).toEqual({ owner: "me", name: "notes" });
    expect(await getMeta(db, "branch")).toBe("main");
    expect(await getMeta(db, "formatVersion")).toBe(1);
  });

  it("keeps the installation address, and a later choice drops the request to choose again", async () => {
    await setMeta(db, "choosing", true);
    await rememberRepo(
      db,
      { owner: "me", name: "notes" },
      "main",
      1,
      "https://github.com/settings/installations/1",
    );
    expect(await getMeta(db, "installationUrl")).toBe(
      "https://github.com/settings/installations/1",
    );
    expect(await getMeta(db, "choosing")).toBeUndefined();
    await rememberRepo(db, { owner: "me", name: "other" }, "main", 1);
    expect(await getMeta(db, "installationUrl")).toBeUndefined();
  });

  it("reads nothing, rather than failing, when the database cannot be read", async () => {
    const broken = {
      meta: { get: unreadable },
    } as unknown as MokayeDatabase;
    expect(await readRememberedRepo(broken)).toBeNull();
    expect(await readFollowedRepo(broken)).toBeNull();
  });

  it("tells a followed repository whose first download has not finished from one that has", async () => {
    expect(await readFollowedRepo(db)).toBeNull();
    await rememberRepo(db, { owner: "me", name: "notes" }, "main", 1);
    expect(await readFollowedRepo(db)).toEqual({
      owner: "me",
      name: "notes",
      branch: "main",
      pulled: false,
    });
    await setMeta(db, "headOid", "abc");
    expect(await readFollowedRepo(db)).toMatchObject({ pulled: true });
  });
});
