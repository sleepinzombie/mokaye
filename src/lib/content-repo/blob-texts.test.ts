/**
 * @file Tests for fetching the text of a batch of files, with a fake client.
 */

import { describe, expect, it, vi } from "vitest";

import { toBase64 } from "@/lib/github/base64";
import type { GitHubClient } from "@/lib/github/client";

import { fetchBlobTexts } from "./blob-texts";

const repo = { owner: "me", name: "notes" };

/**
 * Builds a fake client.
 * @param repository - The `repository` object the batch query returns.
 * @param blobContent - The content the REST blob endpoint returns, when it is used.
 * @returns The client and its spies.
 */
const clientFor = (repository: unknown, blobContent = "") => {
  const graphql = vi.fn(async () => ({ repository }));
  const rest = vi.fn(async () => ({ content: blobContent }));
  return { client: { rest, graphql } as unknown as GitHubClient, graphql, rest };
};

describe("fetchBlobTexts", () => {
  it("asks for no files without a call", async () => {
    const { client, graphql } = clientFor({});
    expect(await fetchBlobTexts(client, repo, [])).toEqual([]);
    expect(graphql).not.toHaveBeenCalled();
  });

  it("fetches a batch in one query with the blob ids as variables", async () => {
    const { client, graphql } = clientFor({
      b0: { text: "# One\n", isBinary: false, isTruncated: false },
      b1: { text: "", isBinary: false, isTruncated: false },
    });
    const files = [
      { path: "a.md", sha: "sha-a", size: 6 },
      { path: "empty.md", sha: "sha-e", size: 0 },
    ];
    expect(await fetchBlobTexts(client, repo, files)).toEqual([
      { path: "a.md", text: "# One\n", blobId: "sha-a" },
      { path: "empty.md", text: "", blobId: "sha-e" },
    ]);
    const [query, variables] = graphql.mock.calls[0] as unknown as [string, Record<string, string>];
    expect(query).toContain("b0: object(oid: $o0)");
    expect(query).toContain("b1: object(oid: $o1)");
    expect(variables).toEqual({ owner: "me", name: "notes", o0: "sha-a", o1: "sha-e" });
  });

  it("leaves out files that are not text", async () => {
    const { client } = clientFor({
      b0: { text: null, isBinary: true, isTruncated: false },
      b1: { text: "kept", isBinary: false, isTruncated: false },
      b2: null,
    });
    const files = ["a", "b", "c"].map((sha) => ({ path: `${sha}.md`, sha, size: 1 }));
    expect((await fetchBlobTexts(client, repo, files)).map((file) => file.path)).toEqual(["b.md"]);
  });

  it("reads a truncated blob through the REST endpoint, whole and in UTF-8", async () => {
    const big = `${"✅ long line\n".repeat(50)}`;
    const { client, rest } = clientFor(
      { b0: { text: "cut", isBinary: false, isTruncated: true } },
      toBase64(big).replace(/(.{60})/g, "$1\n"),
    );
    const [file] = await fetchBlobTexts(client, repo, [
      { path: "big.md", sha: "sha-b", size: 9999 },
    ]);
    expect(file?.text).toBe(big);
    expect(rest).toHaveBeenCalledWith("/repos/me/notes/git/blobs/sha-b");
  });

  it("leaves out a truncated blob that is not valid text", async () => {
    const { client } = clientFor(
      { b0: { text: null, isBinary: false, isTruncated: true } },
      btoa(String.fromCharCode(0xff, 0xfe, 0x00)),
    );
    expect(await fetchBlobTexts(client, repo, [{ path: "x.bin", sha: "s", size: 3 }])).toEqual([]);
  });
});
