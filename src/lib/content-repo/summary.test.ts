/**
 * @file Tests for the summary of the followed repository that Settings shows.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { saveDownloadedBatch } from "@/lib/store/files";
import { setMeta } from "@/lib/store/meta";

import { rememberRepo } from "./remembered";
import { readRepoSummary } from "./summary";

let db: MokayeDatabase;

beforeEach(() => {
  db = createDatabase(`test-${Math.random()}`);
});

afterEach(async () => {
  await db.delete();
});

describe("readRepoSummary", () => {
  it("reads nothing when no repository is followed", async () => {
    expect(await readRepoSummary(db)).toBeNull();
  });

  it("describes a repository whose first download is unfinished", async () => {
    await rememberRepo(db, { owner: "me", name: "notes" }, "main", 1);
    expect(await readRepoSummary(db)).toEqual({
      owner: "me",
      name: "notes",
      branch: "main",
      headOid: null,
      formatVersion: 1,
      installationUrl: null,
      fileCount: 0,
      unsentCount: 0,
    });
  });

  it("counts the files on the device and those with unsent changes", async () => {
    await rememberRepo(
      db,
      { owner: "me", name: "notes" },
      "main",
      1,
      "https://github.com/settings/installations/1",
    );
    await setMeta(db, "headOid", "abc1234def");
    await saveDownloadedBatch(db, [
      { path: "a.md", text: "a", blobId: "1" },
      { path: "b.md", text: "b", blobId: "2" },
    ]);
    await db.files.update("b.md", { content: "edited", dirty: true });
    expect(await readRepoSummary(db)).toMatchObject({
      headOid: "abc1234def",
      installationUrl: "https://github.com/settings/installations/1",
      fileCount: 2,
      unsentCount: 1,
    });
  });
});
