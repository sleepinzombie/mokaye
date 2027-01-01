/**
 * @file Finds what a moved branch changed, by comparing its files with the blob ids this device last saw, and
 * fetches their text. It does not depend on the history, so it works after a force push too.
 */

import { classifyFormat, WORKSPACE_PATH } from "@/lib/content-format/content-format";
import { fetchBlobTexts } from "@/lib/content-repo/blob-texts";
import { BATCH_SIZE } from "@/lib/content-repo/pull-repo";
import type { Head } from "@/lib/content-repo/read-head";
import { listRepoFiles, type TreeFile } from "@/lib/content-repo/tree-files";
import type { GitHubClient } from "@/lib/github/client";
import type { MokayeDatabase } from "@/lib/store/db";

/** A file that changed on GitHub. */
export type Incoming = {
  path: string;
  /** What GitHub holds now, or `null` when the file is gone. */
  blobId: string | null;
  /** Its text, `null` when it is gone, or `undefined` when it is not text. */
  text: string | null | undefined;
};

/** A repository this app follows. */
export type Repo = { owner: string; name: string };

/**
 * Fetches the text of files, a batch at a time.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param files - The files.
 * @returns The text of each path that is text.
 */
const textsOf = async (client: GitHubClient, repo: Repo, files: TreeFile[]) => {
  const texts = new Map<string, string>();
  for (let start = 0; start < files.length; start += BATCH_SIZE) {
    const batch = files.slice(start, start + BATCH_SIZE);
    for (const file of await fetchBlobTexts(client, repo, batch)) texts.set(file.path, file.text);
  }
  return texts;
};

/**
 * Lists what changed between the local copy and a commit.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param repo - The repository.
 * @param head - The commit.
 * @returns The changed files, or `null` when the commit is in a format this app must not touch.
 */
export const readIncoming = async (
  client: GitHubClient,
  db: MokayeDatabase,
  repo: Repo,
  head: Head,
): Promise<Incoming[] | null> => {
  const files = new Map(
    (await listRepoFiles(client, repo, head.tree)).map((file) => [file.path, file]),
  );
  const seen = new Map((await db.files.toArray()).map((row) => [row.path, row.blobId]));
  const changed = [...new Set([...files.keys(), ...seen.keys()])].filter(
    (path) => (seen.get(path) ?? null) !== (files.get(path)?.sha ?? null),
  );
  const texts = await textsOf(
    client,
    repo,
    changed.flatMap((path) => files.get(path) ?? []),
  );
  const marker = texts.get(WORKSPACE_PATH);
  const format = marker === undefined ? "supported" : classifyFormat(marker);
  if (format === "newer" || format === "malformed") return null;
  return changed.map((path) => ({
    path,
    blobId: files.get(path)?.sha ?? null,
    text: files.has(path) ? texts.get(path) : null,
  }));
};
