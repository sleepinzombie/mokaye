/**
 * @file Works out which version a local edit and GitHub's file both came from. Usually that is the version last
 * seen on GitHub. When the device sent a version and never heard what became of it, GitHub may hold it, or may
 * hold a later edit built on it, and then that version is the one to merge from, or its text would appear twice.
 */

import type { GitHubClient } from "@/lib/github/client";
import type { FileRecord } from "@/lib/store/db";

import { gitBlobId } from "./blob-id";
import type { Incoming, Repo } from "./incoming";

/** How far back in a file's history a sent version is looked for. */
const HISTORY = 20;

/**
 * Lists what a file has been, newest first, since a commit.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param head - The commit to start from.
 * @param path - The file.
 * @returns The blob id after each commit that changed it, `null` where the commit deleted it.
 */
const historyOf = async (
  client: GitHubClient,
  repo: Repo,
  head: string,
  path: string,
): Promise<(string | null)[]> => {
  const base = `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;
  const commits = await client.rest<{ sha: string }[]>(
    `${base}/commits?sha=${head}&path=${encodeURIComponent(path)}&per_page=${HISTORY}`,
  );
  if (commits.length === 0) return [];
  const variables = commits.map((_, index) => `, $e${index}: String!`).join("");
  const aliases = commits.map((_, index) => `h${index}: object(expression: $e${index}) { oid }`);
  const { repository } = await client.graphql<{
    repository: Record<string, { oid: string } | null>;
  }>(
    `query($owner: String!, $name: String!${variables}) { repository(owner: $owner, name: $name) { ${aliases.join(" ")} } }`,
    {
      ...repo,
      ...Object.fromEntries(commits.map(({ sha }, index) => [`e${index}`, `${sha}:${path}`])),
    },
  );
  return commits.map((_, index) => repository[`h${index}`]?.oid ?? null);
};

/**
 * Gives the version to merge from.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param head - The commit GitHub is at.
 * @param row - The device's row, when it has one.
 * @param incoming - What GitHub holds now.
 * @returns The text, or `null` when both sides started from nothing.
 */
export const ancestorOf = async (
  client: GitHubClient,
  repo: Repo,
  head: string,
  row: FileRecord | undefined,
  incoming: Incoming,
): Promise<string | null> => {
  if (!row?.sent?.length) return row?.base ?? null;
  const sent = new Map<string | null, string | null>();
  for (const content of row.sent) {
    sent.set(content === null ? null : await gitBlobId(content), content);
  }
  if (sent.has(incoming.blobId)) return sent.get(incoming.blobId) ?? null;
  // Nothing was typed over the version last seen, so there is nothing that could appear twice.
  if (!row.dirty) return row.base;
  for (const blobId of await historyOf(client, repo, head, row.path)) {
    if (sent.has(blobId)) return sent.get(blobId) ?? null;
    // Back at the version last seen, which is from before anything was sent.
    if (blobId === row.blobId) break;
  }
  return row.base;
};
