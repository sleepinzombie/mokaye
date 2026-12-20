/**
 * @file Tests for listing a repository's files: the whole tree in one call, the folder walk when
 * GitHub cuts the answer off, and the folder the first download leaves out.
 */

import { describe, expect, it, vi } from "vitest";

import type { GitHubClient } from "@/lib/github/client";

import { listRepoFiles } from "./tree-files";

const repo = { owner: "me", name: "notes" };

/**
 * Builds a fake client that answers tree reads from a table.
 * @param answers - The answer for each request path.
 * @returns The client and its spy.
 */
const clientFor = (answers: Record<string, unknown>) => {
  const rest = vi.fn(async (path: string) => {
    if (!(path in answers)) throw new Error(`unexpected ${path}`);
    return answers[path];
  });
  return { client: { rest, graphql: vi.fn() } as unknown as GitHubClient, rest };
};

/**
 * Builds a tree entry.
 * @param path - The entry's path.
 * @param type - `blob` or `tree`.
 * @param sha - The entry's id.
 * @returns The entry.
 */
const entry = (path: string, type: string, sha: string) => ({ path, type, sha, size: 10 });

describe("listRepoFiles", () => {
  it("lists every file from one recursive call and skips attachments", async () => {
    const { client, rest } = clientFor({
      "/repos/me/notes/git/trees/t0?recursive=1": {
        truncated: false,
        tree: [
          entry(".mokaye", "tree", "a"),
          entry(".mokaye/workspace.yml", "blob", "b"),
          entry("pages/a--k3f9x2a7qd.md", "blob", "c"),
          entry("attachments/2026/12/x.webp", "blob", "d"),
          entry("vendor", "commit", "e"),
        ],
      },
    });
    const files = await listRepoFiles(client, repo, "t0");
    expect(files.map((file) => file.path)).toEqual([
      ".mokaye/workspace.yml",
      "pages/a--k3f9x2a7qd.md",
    ]);
    expect(rest).toHaveBeenCalledTimes(1);
  });

  it("walks the tree folder by folder when the answer is cut off, still skipping attachments", async () => {
    const { client } = clientFor({
      "/repos/me/notes/git/trees/t0?recursive=1": { truncated: true, tree: [] },
      "/repos/me/notes/git/trees/t0": {
        tree: [
          entry("README.md", "blob", "r"),
          entry("pages", "tree", "tp"),
          entry("attachments", "tree", "ta"),
        ],
      },
      "/repos/me/notes/git/trees/tp": {
        tree: [entry("a.md", "blob", "a"), entry("deep", "tree", "td")],
      },
      "/repos/me/notes/git/trees/td": { tree: [entry("b.md", "blob", "b")] },
    });
    const files = await listRepoFiles(client, repo, "t0");
    expect(files.map((file) => file.path)).toEqual(["README.md", "pages/a.md", "pages/deep/b.md"]);
  });

  it("reports a single folder that is itself too large", async () => {
    const { client } = clientFor({
      "/repos/me/notes/git/trees/t0?recursive=1": { truncated: true, tree: [] },
      "/repos/me/notes/git/trees/t0": { truncated: true, tree: [] },
    });
    await expect(listRepoFiles(client, repo, "t0")).rejects.toThrow("too large");
  });
});
