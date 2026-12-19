/**
 * @file Tests for classifying a repository, one case per state, with a fake GraphQL answer.
 */

import { describe, expect, it, vi } from "vitest";

import type { GitHubClient } from "@/lib/github/client";

import { classifyRepo } from "./classify-repo";

const repoRef = { owner: "me", name: "notes" };

/**
 * Classifies a repository whose GraphQL answer is given.
 * @param repository - The `repository` object GitHub would return.
 * @returns The classification.
 */
const classify = (repository: unknown) => {
  const graphql = vi.fn(async () => ({ repository }));
  return classifyRepo({ rest: vi.fn(), graphql } as unknown as GitHubClient, repoRef);
};

const branch = { name: "main" };

describe("classifyRepo", () => {
  it("calls a repository with no commits empty", async () => {
    expect(await classify({ defaultBranchRef: null, marker: null, root: null })).toEqual({
      state: "empty",
      branch: null,
      format: null,
    });
  });

  it("calls a repository with a commit but no files empty", async () => {
    const result = await classify({
      defaultBranchRef: branch,
      marker: null,
      root: { entries: [] },
    });
    expect(result.state).toBe("empty");
  });

  it("recognises a Mokaye repository at the supported format", async () => {
    const result = await classify({
      defaultBranchRef: branch,
      marker: { text: "format: 1\n" },
      root: { entries: [{ name: ".mokaye" }] },
    });
    expect(result).toEqual({ state: "mokaye", branch: "main", format: 1 });
  });

  it("refuses a repository written by a newer app", async () => {
    const result = await classify({
      defaultBranchRef: branch,
      marker: { text: "format: 2\n" },
      root: { entries: [{ name: ".mokaye" }] },
    });
    expect(result).toMatchObject({ state: "newer", format: 2 });
  });

  it("refuses a repository with files and no marker", async () => {
    const result = await classify({
      defaultBranchRef: branch,
      marker: null,
      root: { entries: [{ name: "package.json" }] },
    });
    expect(result.state).toBe("foreign");
  });

  it.each([{ text: "format: [1" }, { text: null }, {}])(
    "refuses a marker with no usable version: %j",
    async (marker) => {
      const result = await classify({
        defaultBranchRef: branch,
        marker,
        root: { entries: [{ name: ".mokaye" }] },
      });
      expect(result.state).toBe("malformed");
    },
  );

  it("treats a repository GitHub does not return as empty rather than guessing", async () => {
    expect((await classify(null)).state).toBe("empty");
  });
});
