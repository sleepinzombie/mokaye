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

const branch = { name: "main", target: { oid: "abc123" } };

describe("classifyRepo", () => {
  it("calls a repository with no commits empty", async () => {
    expect(await classify({ defaultBranchRef: null, marker: null, root: null })).toEqual({
      state: "empty",
      branch: null,
      headOid: null,
      format: null,
      rootNames: [],
      hasMarker: false,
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

  it.each(["README.md", "README", "readme.rst"])(
    "offers setup for a repository holding only %s",
    async (name) => {
      const result = await classify({
        defaultBranchRef: branch,
        marker: null,
        root: { entries: [{ name }] },
      });
      expect(result).toMatchObject({ state: "starter", headOid: "abc123", rootNames: [name] });
    },
  );

  it("refuses a README beside any other file", async () => {
    const result = await classify({
      defaultBranchRef: branch,
      marker: null,
      root: { entries: [{ name: "README.md" }, { name: "LICENSE" }] },
    });
    expect(result.state).toBe("foreign");
  });

  it.each([[[".mokaye"]], [[".mokaye", "README.md"]]])(
    "finishes a setup that holds only the marker and %j",
    async (names) => {
      const result = await classify({
        defaultBranchRef: branch,
        marker: { text: "format: 1\n" },
        root: { entries: names.map((name) => ({ name })) },
      });
      expect(result).toMatchObject({ state: "incomplete", hasMarker: true, format: 1 });
    },
  );

  it("recognises a Mokaye repository at the supported format", async () => {
    const result = await classify({
      defaultBranchRef: branch,
      marker: { text: "format: 1\n" },
      root: { entries: [{ name: ".mokaye" }, { name: "pages" }] },
    });
    expect(result).toMatchObject({ state: "mokaye", branch: "main", format: 1, hasMarker: true });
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
