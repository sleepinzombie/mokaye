/**
 * @file Decides what a repository is to Mokaye from one GraphQL call. It can be used as it is (`mokaye`),
 * be set up first (`empty`, `starter` for a repository holding only a README, or `incomplete` for a
 * setup that was started and not finished), or be refused (`newer`, `foreign`, `malformed`). The app
 * writes only into the ones that can be set up, and never into a repository of something else.
 */

import { classifyFormat, readFormat, WORKSPACE_PATH } from "@/lib/content-format/content-format";
import type { GitHubClient } from "@/lib/github/client";

import type { RepoRef } from "./installed-repos";
import { isReadme } from "./starter-files";

/** What a repository is. `mokaye` covers a repository at the app's format or an older one. */
export type RepoState =
  "empty" | "starter" | "incomplete" | "mokaye" | "newer" | "foreign" | "malformed";

/** The states in which the app offers to set the repository up. */
export type SetupState = "empty" | "starter" | "incomplete";

/** The state with what the sync and setup need to start from it. */
export type Classification = {
  state: RepoState;
  /** The default branch, or `null` when the repository has no commits yet. */
  branch: string | null;
  /** The commit at the head of that branch, or `null` when there is none yet. */
  headOid: string | null;
  /** The format version in the marker, when there is a usable one. */
  format: number | null;
  /** The names of the files and folders at the root. */
  rootNames: string[];
  /** Whether `.mokaye/workspace.yml` exists. */
  hasMarker: boolean;
};

/**
 * Tells whether a state can be set up.
 * @param state - The state to check.
 * @returns Whether the app offers setup for it.
 */
export const isSetupState = (state: RepoState): state is SetupState =>
  state === "empty" || state === "starter" || state === "incomplete";

type Answer = {
  repository: {
    defaultBranchRef: { name: string; target?: { oid?: string } | null } | null;
    marker: { text?: string | null } | null;
    root: { entries?: { name: string }[] } | null;
  } | null;
};

const QUERY = `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    defaultBranchRef { name target { oid } }
    marker: object(expression: "HEAD:${WORKSPACE_PATH}") { ... on Blob { text } }
    root: object(expression: "HEAD:") { ... on Tree { entries { name } } }
  }
}`;

/**
 * Works out what a repository is.
 * @param client - The GitHub client.
 * @param repo - The repository to look at.
 * @returns Its state, default branch, head commit, format version and root entries.
 * @example
 * await classifyRepo(client, repo); // { state: "empty", branch: null, headOid: null, ... }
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
  const base = { branch, headOid: repository?.defaultBranchRef?.target?.oid ?? null };
  if (!repository || branch === null) {
    return { ...base, state: "empty", format: null, rootNames: [], hasMarker: false };
  }
  const rootNames = (repository.root?.entries ?? []).map((entry) => entry.name);
  const hasMarker = repository.marker !== null;
  const found = { ...base, rootNames, hasMarker };

  if (repository.marker !== null) {
    const text = typeof repository.marker.text === "string" ? repository.marker.text : "";
    const verdict = classifyFormat(text);
    if (verdict === "newer") return { ...found, state: "newer", format: readFormat(text) };
    if (verdict === "malformed") return { ...found, state: "malformed", format: null };
    const unfinished = rootNames.every((name) => name === ".mokaye" || isReadme(name));
    return { ...found, state: unfinished ? "incomplete" : "mokaye", format: readFormat(text) };
  }
  const [only] = rootNames;
  if (rootNames.length === 0) return { ...found, state: "empty", format: null };
  const starter = rootNames.length === 1 && only !== undefined && isReadme(only);
  return { ...found, state: starter ? "starter" : "foreign", format: null };
};
