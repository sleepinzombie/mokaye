/**
 * @file Decides what a repository is to Mokaye from one GraphQL call: empty, already a Mokaye
 * repository, written by a newer app, a repository of something else, or a Mokaye repository whose
 * marker cannot be read. Only the first two can be used, and the app writes only into an empty
 * repository or one that already carries the marker.
 */

import { classifyFormat, readFormat, WORKSPACE_PATH } from "@/lib/content-format/content-format";
import type { GitHubClient } from "@/lib/github/client";

import type { RepoRef } from "./installed-repos";

/** What a repository is. `mokaye` covers a repository at the app's format or an older one. */
export type RepoState = "empty" | "mokaye" | "newer" | "foreign" | "malformed";

/** The state with what the sync needs to start from it. */
export type Classification = {
  state: RepoState;
  /** The default branch, or `null` when the repository has no commits yet. */
  branch: string | null;
  /** The format version in the marker, when there is a usable one. */
  format: number | null;
};

type Answer = {
  repository: {
    defaultBranchRef: { name: string } | null;
    marker: { text?: string | null } | null;
    root: { entries?: { name: string }[] } | null;
  } | null;
};

const QUERY = `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    defaultBranchRef { name }
    marker: object(expression: "HEAD:${WORKSPACE_PATH}") { ... on Blob { text } }
    root: object(expression: "HEAD:") { ... on Tree { entries { name } } }
  }
}`;

/**
 * Works out what a repository is.
 * @param client - The GitHub client.
 * @param repo - The repository to look at.
 * @returns Its state, default branch and format version.
 * @example
 * await classifyRepo(client, repo); // { state: "empty", branch: null, format: null }
 */
export const classifyRepo = async (
  client: GitHubClient,
  repo: Pick<RepoRef, "owner" | "name">,
): Promise<Classification> => {
  const { repository } = await client.graphql<Answer>(QUERY, {
    owner: repo.owner,
    name: repo.name,
  });
  const branch = repository?.defaultBranchRef?.name ?? null;
  if (!repository || branch === null) return { state: "empty", branch: null, format: null };

  if (repository.marker !== null) {
    const text = repository.marker.text;
    const format = typeof text === "string" ? readFormat(text) : null;
    const verdict = classifyFormat(typeof text === "string" ? text : "");
    if (verdict === "newer") return { state: "newer", branch, format };
    if (verdict === "malformed") return { state: "malformed", branch, format: null };
    return { state: "mokaye", branch, format };
  }
  const files = repository.root?.entries?.length ?? 0;
  return { state: files === 0 ? "empty" : "foreign", branch, format: null };
};
