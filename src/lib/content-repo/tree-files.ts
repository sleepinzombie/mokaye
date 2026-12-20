/**
 * @file Lists the files of a repository at one commit, for the first download. The whole tree comes
 * in one call when GitHub can return it. When GitHub says the answer was cut off, the tree is walked
 * one folder at a time instead. The `attachments` folder is left out, because images are loaded when
 * they are first shown, not in the first download.
 */

import type { GitHubClient } from "@/lib/github/client";
import { githubError } from "@/lib/github/errors";

import type { RepoRef } from "./installed-repos";

/** A file to download: its path, the blob it points at and its size in bytes. */
export type TreeFile = { path: string; sha: string; size: number };

type Entry = { path: string; type: string; sha: string; size?: number };
type TreeAnswer = { truncated?: boolean; tree: Entry[] };

const SKIPPED_FOLDER = "attachments";

/**
 * Tells whether a path is inside the folder the first download leaves out.
 * @param path - A path from the repository's root.
 * @returns Whether it is skipped.
 */
const isSkipped = (path: string): boolean =>
  path === SKIPPED_FOLDER || path.startsWith(`${SKIPPED_FOLDER}/`);

/**
 * Reads one tree.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param sha - The tree's id.
 * @param recursive - Whether to include every folder below it.
 * @returns GitHub's answer.
 */
const readTree = (
  client: GitHubClient,
  repo: Pick<RepoRef, "owner" | "name">,
  sha: string,
  recursive: boolean,
): Promise<TreeAnswer> =>
  client.rest<TreeAnswer>(
    `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/git/trees/${sha}${recursive ? "?recursive=1" : ""}`,
  );

/**
 * Keeps the files of a tree that should be downloaded.
 * @param entries - The tree's entries.
 * @param prefix - The path of the folder the tree is in, with a trailing slash, or an empty string.
 * @returns The files, with paths from the repository's root.
 */
const toFiles = (entries: Entry[], prefix: string): TreeFile[] =>
  entries
    .filter((entry) => entry.type === "blob" && !isSkipped(`${prefix}${entry.path}`))
    .map((entry) => ({ path: `${prefix}${entry.path}`, sha: entry.sha, size: entry.size ?? 0 }));

/**
 * Lists a folder and everything below it, one folder per call.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param sha - The folder's tree id.
 * @param prefix - The folder's path with a trailing slash, or an empty string for the root.
 * @returns The files.
 */
const walk = async (
  client: GitHubClient,
  repo: Pick<RepoRef, "owner" | "name">,
  sha: string,
  prefix: string,
): Promise<TreeFile[]> => {
  const level = await readTree(client, repo, sha, false);
  if (level.truncated) throw githubError("invalid", "A single folder is too large to list.");
  const files = toFiles(level.tree, prefix);
  const folders = level.tree.filter(
    (entry) => entry.type === "tree" && !isSkipped(`${prefix}${entry.path}`),
  );
  for (const folder of folders) {
    files.push(...(await walk(client, repo, folder.sha, `${prefix}${folder.path}/`)));
  }
  return files;
};

/**
 * Lists the files to download from a commit's tree.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param treeSha - The id of the commit's tree.
 * @returns The files, without anything under `attachments`.
 * @example
 * await listRepoFiles(client, repo, tree); // [{ path: "pages/a--k3f9x2a7qd.md", sha: "…", size: 120 }]
 */
export const listRepoFiles = async (
  client: GitHubClient,
  repo: Pick<RepoRef, "owner" | "name">,
  treeSha: string,
): Promise<TreeFile[]> => {
  const whole = await readTree(client, repo, treeSha, true);
  return whole.truncated ? walk(client, repo, treeSha, "") : toFiles(whole.tree, "");
};
