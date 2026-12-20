/**
 * @file The first download of a repository. It reads the branch head and its tree, fetches the files
 * that are not already on the device in batches, and stores each batch as it arrives, so memory stays
 * flat and an interrupted download keeps what it got. The head commit is stored last: until it is,
 * the download counts as unfinished and the next open carries on, skipping every file whose blob is
 * already stored. Files removed on GitHub since an earlier attempt are removed here too, unless
 * they have unsent edits.
 */

import type { GitHubClient } from "@/lib/github/client";
import type { MokayeDatabase } from "@/lib/store/db";
import { saveDownloadedBatch } from "@/lib/store/files";
import { setMeta } from "@/lib/store/meta";

import { fetchBlobTexts } from "./blob-texts";
import { listRepoFiles } from "./tree-files";

/** The repository and branch to download. */
export type PullTarget = { owner: string; name: string; branch: string };

/** How far a download has got, in files. */
export type PullProgress = { done: number; total: number };

/** The size of a batch. A batch of 60 took about two seconds in the earlier measurements. */
export const BATCH_SIZE = 60;

type BranchAnswer = { commit: { sha: string; commit: { tree: { sha: string } } } };

/**
 * Removes the files a repository no longer has, leaving any with unsent edits.
 * @param db - The database.
 * @param keep - The paths the repository has.
 */
const removeStale = async (db: MokayeDatabase, keep: Set<string>): Promise<void> => {
  const stale = await db.files
    .toCollection()
    .filter((file) => !keep.has(file.path) && !file.dirty)
    .primaryKeys();
  await db.files.bulkDelete(stale);
};

/**
 * Downloads a repository into the local store.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param target - The repository and branch.
 * @param onProgress - Called with the count after each batch, and once at the start.
 * @returns The commit the copy now matches.
 * @example
 * await pullRepository(client, db, { owner: "me", name: "notes", branch: "main" }, console.log);
 */
export const pullRepository = async (
  client: GitHubClient,
  db: MokayeDatabase,
  target: PullTarget,
  onProgress: (progress: PullProgress) => void,
): Promise<string> => {
  const branch = await client.rest<BranchAnswer>(
    `/repos/${encodeURIComponent(target.owner)}/${encodeURIComponent(target.name)}/branches/${encodeURIComponent(target.branch)}`,
  );
  const files = await listRepoFiles(client, target, branch.commit.commit.tree.sha);
  const stored = await db.files.bulkGet(files.map((file) => file.path));
  const pending = files.filter((file, index) => stored[index]?.blobId !== file.sha);
  let done = files.length - pending.length;
  onProgress({ done, total: files.length });

  for (let start = 0; start < pending.length; start += BATCH_SIZE) {
    const batch = pending.slice(start, start + BATCH_SIZE);
    await saveDownloadedBatch(db, await fetchBlobTexts(client, target, batch));
    done += batch.length;
    onProgress({ done, total: files.length });
  }
  await removeStale(db, new Set(files.map((file) => file.path)));
  await setMeta(db, "headOid", branch.commit.sha);
  return branch.commit.sha;
};
