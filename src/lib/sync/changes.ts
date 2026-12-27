/**
 * @file What waits to be published: the files that differ from what GitHub has, and how much of them one
 * commit can carry.
 */

import type { MokayeDatabase } from "@/lib/store/db";

import { gitBlobId } from "./blob-id";

/** One file to send. `content` and `blobId` are `null` for a delete. */
export type Change = { path: string; content: string | null; blobId: string | null };

/** GitHub gives up after about 11 seconds, which 1,000 files stayed within and 1,500 did not. */
export const MAX_FILES = 250;
/** The most a commit's files may come to once encoded. */
export const MAX_BYTES = 8 * 1024 * 1024;

/**
 * Lists what waits to be published.
 * @param db - The database.
 * @param paths - The files to look at; every file when left out.
 * @returns The changes. A delete of a file GitHub does not have is left out, because it would refuse the commit.
 */
export const readChanges = async (
  db: MokayeDatabase,
  paths?: readonly string[],
): Promise<Change[]> => {
  const rows = paths
    ? (await db.files.bulkGet([...paths])).filter((row) => row !== undefined)
    : await db.files.toArray();
  const waiting = rows.filter((row) => row.dirty && (row.content !== null || row.base !== null));
  return Promise.all(
    waiting.map(async ({ path, content }) => ({
      path,
      content,
      blobId: content === null ? null : await gitBlobId(content),
    })),
  );
};

/**
 * Takes as many changes as one commit can carry.
 * @param changes - What waits.
 * @returns The first of them, at least one.
 */
export const firstBatch = (changes: readonly Change[]): Change[] => {
  const batch: Change[] = [];
  let size = 0;
  for (const change of changes) {
    const bytes = new TextEncoder().encode(change.content ?? "").length;
    size += Math.ceil(bytes / 3) * 4;
    if (batch.length > 0 && (batch.length === MAX_FILES || size > MAX_BYTES)) break;
    batch.push(change);
  }
  return batch;
};

/**
 * Remembers what is about to be sent, before it is sent. A file renamed or removed since it was read is left
 * out and waits for the next publish.
 * @param db - The database.
 * @param batch - The changes about to be sent.
 * @returns The ones to send.
 */
export const recordSent = (db: MokayeDatabase, batch: readonly Change[]): Promise<Change[]> =>
  db.transaction("rw", db.files, async () => {
    const found: Change[] = [];
    for (const change of batch) {
      const row = await db.files.get(change.path);
      if (!row) continue;
      const sent = row.sent ?? [];
      if (!sent.includes(change.content)) {
        await db.files.put({ ...row, sent: [...sent, change.content] });
      }
      found.push(change);
    }
    return found;
  });
