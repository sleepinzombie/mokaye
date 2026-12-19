/**
 * @file Tests for remembering the chosen repository in the local database.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { getMeta } from "@/lib/store/meta";

import { readRememberedRepo, rememberRepo } from "./remembered";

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

  it("reads nothing, rather than failing, when the database cannot be read", async () => {
    const broken = {
      meta: { get: unreadable },
    } as unknown as MokayeDatabase;
    expect(await readRememberedRepo(broken)).toBeNull();
  });
});
