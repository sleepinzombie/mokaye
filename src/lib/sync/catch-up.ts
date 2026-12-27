/**
 * @file Decides what to make of a branch that moved. When everything that changed is something this device
 * sent, such as a commit whose reply was lost or that landed after a timeout, the copy moves with it and
 * nothing is merged with itself. Anything else means GitHub has changes the device has not seen.
 */

import type { Head } from "@/lib/content-repo/read-head";
import { listRepoFiles } from "@/lib/content-repo/tree-files";
import type { GitHubClient } from "@/lib/github/client";
import { isGitHubError } from "@/lib/github/errors";
import type { FileRecord, MokayeDatabase } from "@/lib/store/db";

import { gitBlobId } from "./blob-id";
import type { Change } from "./changes";
import { settle } from "./settle";

type Repo = { owner: string; name: string };

/**
 * Lists the files of a commit with their blob ids.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param tree - The commit's tree.
 * @returns The blob id of each path.
 */
const filesOf = async (client: GitHubClient, repo: Repo, tree: string) =>
  new Map((await listRepoFiles(client, repo, tree)).map((file) => [file.path, file.sha]));

/**
 * Reads the tree of a commit.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param commit - The commit.
 * @returns The tree, or `null` when GitHub no longer has the commit.
 */
const treeOfCommit = async (
  client: GitHubClient,
  repo: Repo,
  commit: string,
): Promise<string | null> => {
  try {
    const answer = await client.rest<{ tree: { sha: string } }>(
      `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/git/commits/${commit}`,
    );
    return answer.tree.sha;
  } catch (error) {
    if (isGitHubError(error, "not-found")) return null;
    throw error;
  }
};

/**
 * Finds the version this device sent that GitHub now holds at a path.
 * @param row - The device's row.
 * @param blobId - What GitHub holds, or `null` when the file is gone.
 * @returns The version, or `null` when none of them is it.
 */
const sentVersion = async (row: FileRecord, blobId: string | null): Promise<Change | null> => {
  for (const content of row.sent ?? []) {
    const id = content === null ? null : await gitBlobId(content);
    if (id === blobId) return { path: row.path, content, blobId };
  }
  return null;
};

/**
 * Brings the copy to a new head when every change up to it is one the device sent. Files that are as sent are
 * recorded either way.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param repo - The repository.
 * @param from - The commit the copy matches.
 * @param head - The head now.
 * @returns Whether the copy now matches the head.
 */
export const catchUp = async (
  client: GitHubClient,
  db: MokayeDatabase,
  repo: Repo,
  from: string,
  head: Head,
): Promise<boolean> => {
  const tree = await treeOfCommit(client, repo, from);
  if (tree === null) return false;
  const [before, after] = await Promise.all([
    filesOf(client, repo, tree),
    filesOf(client, repo, head.tree),
  ]);
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter(
    (path) => before.get(path) !== after.get(path),
  );
  const rows = await db.files.bulkGet(changed);
  const ours: Change[] = [];
  let all = true;
  for (const [index, path] of changed.entries()) {
    const row = rows[index];
    const blobId = after.get(path) ?? null;
    const version = row ? await sentVersion(row, blobId) : null;
    if (version) ours.push(version);
    else if (row ? row.blobId !== blobId : blobId !== null) all = false;
  }
  await settle(db, ours, all ? head.oid : null);
  return all;
};
