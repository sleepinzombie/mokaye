/**
 * @file Tests for the first download: files and settings reach the store, an interrupted download
 * resumes without fetching again, the head commit is stored last, and files removed on GitHub are
 * removed here unless they have unsent edits.
 */

import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { GitHubClient } from "@/lib/github/client";
import { createDatabase, type MokayeDatabase } from "@/lib/store/db";
import { getMeta } from "@/lib/store/meta";
import { createDevice, download, textOn } from "@/test/github/device";
import { createFakeGitHub, failNext } from "@/test/github/fake-github";
import { blobId } from "@/test/github/repository";

import { BATCH_SIZE, pullRepository } from "./pull-repo";

const target = { owner: "me", name: "notes", branch: "main" };

let db: MokayeDatabase;

beforeEach(() => {
  db = createDatabase(`test-${Math.random()}`);
});

afterEach(async () => {
  await db.delete();
});

/**
 * Builds a fake client for a repository with the given files.
 * @param names - The file names; each file's text is derived from its name.
 * @param failAfter - How many batch queries succeed before the next one fails.
 * @returns The client and its batch spy.
 */
const repoWith = (names: string[], failAfter = Infinity) => {
  let queries = 0;
  const rest = vi.fn(async (path: string) => {
    if (path.includes("/branches/")) {
      const commit = { tree: { sha: "tree-1" }, message: "", committer: { date: "" } };
      return { commit: { sha: "head-1", commit } };
    }
    return {
      truncated: false,
      tree: names.map((name) => ({ path: name, type: "blob", sha: `sha-${name}`, size: 1 })),
    };
  });
  const graphql = vi.fn(async (_query: string, variables: Record<string, string>) => {
    queries += 1;
    if (queries > failAfter) throw new Error("connection lost");
    const repository: Record<string, unknown> = {};
    Object.entries(variables)
      .filter(([key]) => key.startsWith("o"))
      .forEach(([key, sha]) => {
        repository[`b${key.slice(1)}`] = { text: `text of ${sha}`, isBinary: false };
      });
    return { repository };
  });
  return { client: { rest, graphql } as unknown as GitHubClient, graphql };
};

describe("pullRepository", () => {
  it("stores every file and the head commit, and reports progress", async () => {
    const { client } = repoWith(["a.md", "b.md", "c.md"]);
    const progress = vi.fn();
    expect(await pullRepository(client, db, target, progress)).toBe("head-1");
    expect(await db.files.count()).toBe(3);
    expect(await db.files.get("b.md")).toMatchObject({
      content: "text of sha-b.md",
      base: "text of sha-b.md",
      dirty: false,
      blobId: "sha-b.md",
    });
    expect(await getMeta(db, "headOid")).toBe("head-1");
    expect(progress.mock.calls.map(([p]) => p)).toEqual([
      { done: 0, total: 3 },
      { done: 3, total: 3 },
    ]);
  });

  it("fetches in batches and reports each one", async () => {
    const names = Array.from({ length: BATCH_SIZE + 5 }, (_, i) => `f${i}.md`);
    const { client, graphql } = repoWith(names);
    const progress = vi.fn();
    await pullRepository(client, db, target, progress);
    expect(graphql).toHaveBeenCalledTimes(2);
    expect(progress).toHaveBeenLastCalledWith({ done: BATCH_SIZE + 5, total: BATCH_SIZE + 5 });
    expect(await db.files.count()).toBe(BATCH_SIZE + 5);
  });

  it("keeps what an interrupted download got and does not store the head commit", async () => {
    const names = Array.from({ length: BATCH_SIZE * 2 }, (_, i) => `f${i}.md`);
    const { client } = repoWith(names, 1);
    await expect(pullRepository(client, db, target, vi.fn())).rejects.toThrow("connection lost");
    expect(await db.files.count()).toBe(BATCH_SIZE);
    expect(await getMeta(db, "headOid")).toBeUndefined();
  });

  it("resumes by fetching only the files that are not stored yet", async () => {
    const names = Array.from({ length: BATCH_SIZE * 2 }, (_, i) => `f${i}.md`);
    await expect(pullRepository(repoWith(names, 1).client, db, target, vi.fn())).rejects.toThrow();
    const { client, graphql } = repoWith(names);
    const progress = vi.fn();
    await pullRepository(client, db, target, progress);
    expect(graphql).toHaveBeenCalledTimes(1);
    expect(progress.mock.calls[0]?.[0]).toEqual({ done: BATCH_SIZE, total: BATCH_SIZE * 2 });
    expect(await db.files.count()).toBe(BATCH_SIZE * 2);
    expect(await getMeta(db, "headOid")).toBe("head-1");
  });

  it("removes files GitHub no longer has, but keeps one with unsent edits", async () => {
    await pullRepository(repoWith(["a.md", "gone.md", "mine.md"]).client, db, target, vi.fn());
    await db.files.update("mine.md", { content: "edited", dirty: true });
    await pullRepository(repoWith(["a.md"]).client, db, target, vi.fn());
    expect((await db.files.toCollection().primaryKeys()).sort()).toEqual(["a.md", "mine.md"]);
    expect((await db.files.get("mine.md"))?.content).toBe("edited");
  });
});

describe("pullRepository against the simulated GitHub", () => {
  it("downloads every file byte for byte with Git's ids, resuming after a lost connection", async () => {
    const files = {
      "pages/a--k3f9x2a7qd.md": "\uFEFF---\ntitle: Café 🇲🇺\n---\r\n\r\nText\r\n",
      "journal/2026/2026-12-12.md": "",
      "attachments/x.webp": "not downloaded",
      "README.md": "# Notes\n",
    };
    const github = createFakeGitHub(files);
    const device = createDevice(github);
    failNext(github, "blobs", "lost");
    await expect(download(device)).rejects.toMatchObject({ kind: "network" });
    expect(await download(device)).toBe(github.repo.head);
    expect(await device.db.files.count()).toBe(3);
    for (const [path, text] of Object.entries(files).filter(([path]) => !path.startsWith("att"))) {
      expect(await textOn(device, path)).toBe(text);
      expect((await device.db.files.get(path))?.blobId).toBe(blobId(Buffer.from(text)));
    }
    await device.db.delete();
  });
});
