/**
 * @file Fetches the text of a batch of files in one GraphQL query, one alias per file. A file that is
 * not text is left out. A file too large for the query's answer is read through the REST blob
 * endpoint instead, so it is neither dropped nor cut short.
 */

import { fromBase64 } from "@/lib/github/base64";
import type { GitHubClient } from "@/lib/github/client";

import type { RepoRef } from "./installed-repos";
import type { TreeFile } from "./tree-files";

/** A downloaded file: its path, text and the blob the text came from. */
export type FetchedFile = { path: string; text: string; blobId: string };

type BlobAnswer = { text?: string | null; isBinary?: boolean; isTruncated?: boolean } | null;

/**
 * Builds the query for a batch, with the blob ids as variables.
 * @param count - How many files the batch holds.
 * @returns The query text.
 */
const batchQuery = (count: number): string => {
  const indexes = Array.from({ length: count }, (_, index) => index);
  const variables = indexes.map((index) => `, $o${index}: GitObjectID!`).join("");
  const aliases = indexes
    .map(
      (index) => `b${index}: object(oid: $o${index}) { ... on Blob { text isBinary isTruncated } }`,
    )
    .join(" ");
  return `query($owner: String!, $name: String!${variables}) { repository(owner: $owner, name: $name) { ${aliases} } }`;
};

/**
 * Reads a blob that was too large for the query, through the REST endpoint.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param sha - The blob's id.
 * @returns The text, or `null` when the file is not valid UTF-8 text.
 */
const readLargeBlob = async (
  client: GitHubClient,
  repo: Pick<RepoRef, "owner" | "name">,
  sha: string,
): Promise<string | null> => {
  const blob = await client.rest<{ content: string }>(
    `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/git/blobs/${sha}`,
  );
  try {
    return fromBase64(blob.content);
  } catch {
    return null;
  }
};

/**
 * Fetches the text of a batch of files.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param files - The files to fetch, a few dozen at most.
 * @returns The files that are text, with their text.
 */
export const fetchBlobTexts = async (
  client: GitHubClient,
  repo: Pick<RepoRef, "owner" | "name">,
  files: readonly TreeFile[],
): Promise<FetchedFile[]> => {
  if (files.length === 0) return [];
  const variables = Object.fromEntries(files.map((file, index) => [`o${index}`, file.sha]));
  const { repository } = await client.graphql<{ repository: Record<string, BlobAnswer> | null }>(
    batchQuery(files.length),
    { owner: repo.owner, name: repo.name, ...variables },
  );
  const found: FetchedFile[] = [];
  for (const [index, file] of files.entries()) {
    const blob = repository?.[`b${index}`];
    if (!blob || blob.isBinary) continue;
    const text = blob.isTruncated ? await readLargeBlob(client, repo, file.sha) : blob.text;
    if (typeof text === "string") found.push({ path: file.path, text, blobId: file.sha });
  }
  return found;
};
