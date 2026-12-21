/**
 * @file Tests for listing the repositories the app is installed on, with a fake client.
 */

import { describe, expect, it, vi } from "vitest";

import type { GitHubClient } from "@/lib/github/client";

import { canWriteContents, listInstalledRepos, safeInstallationUrl } from "./installed-repos";

/**
 * Builds a repository as GitHub returns it.
 * @param name - The repository name.
 * @param extra - Fields to override.
 * @returns The repository.
 */
const repo = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  owner: { login: "me" },
  default_branch: "main",
  private: true,
  archived: false,
  ...extra,
});

/**
 * Builds a client that answers from a table of paths.
 * @param answers - The answer for each path, including its query.
 * @returns The client and its spy.
 */
const clientFor = (answers: Record<string, unknown>) => {
  const rest = vi.fn(async (path: string) => {
    if (!(path in answers)) throw new Error(`unexpected ${path}`);
    return answers[path];
  });
  return { client: { rest, graphql: vi.fn() } as unknown as GitHubClient, rest };
};

describe("listInstalledRepos", () => {
  it("returns an empty list when the app is installed nowhere", async () => {
    const { client } = clientFor({
      "/user/installations?per_page=100&page=1": { installations: [] },
    });
    expect(await listInstalledRepos(client)).toEqual([]);
  });

  it("lists repositories sorted by name, skipping archived ones and duplicates", async () => {
    const { client } = clientFor({
      "/user/installations?per_page=100&page=1": {
        installations: [
          { id: 1, html_url: "https://github.com/settings/installations/1" },
          { id: 2 },
        ],
      },
      "/user/installations/1/repositories?per_page=100&page=1": {
        repositories: [repo("zeta"), repo("old", { archived: true }), repo("alpha")],
      },
      "/user/installations/2/repositories?per_page=100&page=1": {
        repositories: [repo("alpha", { private: false })],
      },
    });
    const repos = await listInstalledRepos(client);
    expect(repos.map((r) => `${r.owner}/${r.name}`)).toEqual(["me/alpha", "me/zeta"]);
    expect(repos[1]).toEqual({
      owner: "me",
      name: "zeta",
      defaultBranch: "main",
      installationId: 1,
      installationUrl: "https://github.com/settings/installations/1",
      isPrivate: true,
      canWrite: true,
    });
  });

  it("marks the repositories of an installation without Contents write access", async () => {
    const { client } = clientFor({
      "/user/installations?per_page=100&page=1": {
        installations: [
          { id: 1, permissions: { contents: "read", metadata: "read" } },
          { id: 2, permissions: { contents: "write" } },
        ],
      },
      "/user/installations/1/repositories?per_page=100&page=1": { repositories: [repo("a")] },
      "/user/installations/2/repositories?per_page=100&page=1": { repositories: [repo("b")] },
    });
    const repos = await listInstalledRepos(client);
    expect(repos.map((r) => [r.name, r.canWrite])).toEqual([
      ["a", false],
      ["b", true],
    ]);
  });

  it("reads further pages while a page is full", async () => {
    const full = Array.from({ length: 100 }, (_, i) => repo(`r${String(i).padStart(3, "0")}`));
    const { client, rest } = clientFor({
      "/user/installations?per_page=100&page=1": { installations: [{ id: 1 }] },
      "/user/installations/1/repositories?per_page=100&page=1": { repositories: full },
      "/user/installations/1/repositories?per_page=100&page=2": { repositories: [repo("last")] },
    });
    expect(await listInstalledRepos(client)).toHaveLength(101);
    expect(rest).toHaveBeenCalledTimes(3);
  });
});

describe("canWriteContents", () => {
  it.each([
    [{ contents: "write" }, true],
    [{ contents: "read" }, false],
    [{ metadata: "read" }, false],
    [undefined, true],
    [null, true],
  ])("answers for %j", (permissions, expected) => {
    expect(canWriteContents(permissions)).toBe(expected);
  });
});

describe("safeInstallationUrl", () => {
  it.each([
    "https://github.com/settings/installations/1",
    "https://github.com/organizations/example-org/settings/installations/2",
  ])("keeps %s", (url) => {
    expect(safeInstallationUrl(url)).toBe(url);
  });

  it.each([
    undefined,
    null,
    42,
    "",
    "not a url",
    "http://github.com/settings/installations/1",
    "https://github.com.example.com/x",
    "https://example.com/settings/installations/1",
    "javascript:alert(1)",
  ])("rejects %j", (url) => {
    expect(safeInstallationUrl(url)).toBeNull();
  });
});
