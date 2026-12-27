/**
 * @file Tests for setting up a repository, with a fake client that records its calls.
 */

import { describe, expect, it, vi } from "vitest";

import type { GitHubClient } from "@/lib/github/client";
import { clientFor, createFakeGitHub } from "@/test/github/fake-github";
import { headFiles } from "@/test/github/repository";

import { classifyRepo } from "./classify-repo";
import { listInstalledRepos } from "./installed-repos";
import { setUpRepo, type SetupTarget } from "./setup-repo";

const repo = { owner: "me", name: "notes", defaultBranch: "main" };

/**
 * Builds a client whose first commit and later commit return known ids.
 * @returns The client and its two spies.
 */
const fakeClient = () => {
  const rest = vi.fn(async () => ({ commit: { sha: "first" } }));
  const graphql = vi.fn(async () => ({ createCommitOnBranch: { commit: { oid: "second" } } }));
  return { client: { rest, graphql } as unknown as GitHubClient, rest, graphql };
};

/**
 * Decodes the text of one added file.
 * @param files - The additions of a commit.
 * @param path - The file's path.
 * @returns Its text, or an empty string when it is not in the commit.
 */
const decode = (files: { path: string; contents: string }[], path: string): string =>
  Buffer.from(files.find((file) => file.path === path)?.contents ?? "", "base64").toString();

/**
 * Reads the input of a commit and the paths it adds.
 * @param call - The arguments of the `graphql` call, when there was one.
 * @returns The input, the added paths and the added files.
 */
const added = (call: unknown[] | undefined) => {
  const { input } = (call ?? [])[1] as {
    input: {
      expectedHeadOid: string;
      branch: { repositoryNameWithOwner: string; branchName: string };
      fileChanges: { additions: { path: string; contents: string }[] };
    };
  };
  const files = input.fileChanges.additions;
  return { input, files, paths: files.map((file) => file.path) };
};

/**
 * Builds a setup target, by default a repository with a commit and nothing else.
 * @param extra - Fields to override.
 * @returns The target.
 */
const target = (extra: Partial<SetupTarget>): SetupTarget => ({
  repo,
  branch: "main",
  headOid: "head",
  rootNames: [],
  hasMarker: false,
  ...extra,
});

describe("setUpRepo", () => {
  it("writes the marker with the Contents API in a repository with no commit, then the rest in one commit", async () => {
    const { client, rest, graphql } = fakeClient();
    const result = await setUpRepo(client, target({ branch: null, headOid: null }));
    const [path, init] = rest.mock.calls[0] as unknown as [string, RequestInit];
    expect(path).toBe("/repos/me/notes/contents/.mokaye/workspace.yml");
    expect(init.method).toBe("PUT");
    const commit = added(graphql.mock.calls[0]);
    expect(commit.input.expectedHeadOid).toBe("first");
    expect(commit.input.branch).toEqual({
      repositoryNameWithOwner: "me/notes",
      branchName: "main",
    });
    expect(commit.paths).toEqual([
      "README.md",
      "databases/tasks--t4sk5d8b2x/database.yml",
      "databases/bookmarks--b00km4rk5q/database.yml",
    ]);
    expect(result).toEqual({
      headOid: "second",
      written: [
        ".mokaye/workspace.yml",
        "README.md",
        "databases/tasks--t4sk5d8b2x/database.yml",
        "databases/bookmarks--b00km4rk5q/database.yml",
      ],
    });
  });

  it("uses one commit and keeps the README in a repository that has only one", async () => {
    const { client, rest, graphql } = fakeClient();
    await setUpRepo(client, target({ rootNames: ["README.md"] }));
    expect(rest).not.toHaveBeenCalled();
    expect(graphql).toHaveBeenCalledTimes(1);
    const commit = added(graphql.mock.calls[0]);
    expect(commit.input.expectedHeadOid).toBe("head");
    expect(commit.paths).toEqual([
      ".mokaye/workspace.yml",
      "databases/tasks--t4sk5d8b2x/database.yml",
      "databases/bookmarks--b00km4rk5q/database.yml",
    ]);
    expect(decode(commit.files, ".mokaye/workspace.yml")).toBe("format: 1\n");
  });

  it("finishes an unfinished setup without writing a second marker", async () => {
    const { client, graphql } = fakeClient();
    await setUpRepo(client, target({ rootNames: [".mokaye"], hasMarker: true }));
    expect(added(graphql.mock.calls[0]).paths).not.toContain(".mokaye/workspace.yml");
  });

  it("changes nothing when nothing is missing", async () => {
    const { client, rest, graphql } = fakeClient();
    const result = await setUpRepo(
      client,
      target({ rootNames: [".mokaye", "README.md", "databases"], hasMarker: true }),
    );
    expect(result).toEqual({ headOid: "head", written: [] });
    expect(rest).not.toHaveBeenCalled();
    expect(graphql).not.toHaveBeenCalled();
  });

  it("leaves the marker alone and reports the failure when the second commit fails", async () => {
    const { client, rest, graphql } = fakeClient();
    graphql.mockRejectedValueOnce(new Error("failed"));
    await expect(setUpRepo(client, target({ branch: null, headOid: null }))).rejects.toThrow(
      "failed",
    );
    expect(rest).toHaveBeenCalledTimes(1);
  });
});

describe("setUpRepo against the simulated GitHub", () => {
  it.each([
    ["an empty repository", "empty", {}],
    ["a repository holding only a README", "starter", { "README.md": "Mine\n" }],
  ])("turns %s into one the app can open", async (_name, state, files) => {
    const github = createFakeGitHub(files as Record<string, string>);
    const client = clientFor(github);
    const [found] = await listInstalledRepos(client);
    const before = await classifyRepo(client, found!);
    expect(before.state).toBe(state);
    const { headOid } = await setUpRepo(client, { ...before, repo: found! });
    expect(headOid).toBe(github.repo.head);
    expect((await classifyRepo(client, found!)).state).toBe("mokaye");
    expect(headFiles(github.repo).get(".mokaye/workspace.yml")?.toString()).toBe("format: 1\n");
    if ("README.md" in files) {
      expect(headFiles(github.repo).get("README.md")?.toString()).toBe("Mine\n");
    }
  });
});
