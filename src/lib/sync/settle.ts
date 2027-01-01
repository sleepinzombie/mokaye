/**
 * @file Records what GitHub now holds, after a commit or after finding that an earlier one landed.
 */

import type { FileRecord, MokayeDatabase } from "@/lib/store/db";
import { setMeta } from "@/lib/store/meta";

import type { Change } from "./changes";

/**
 * Gives a row as it is once GitHub holds a change. Text written since it was sent still waits.
 * @param row - The row.
 * @param change - What GitHub holds.
 * @returns The new row.
 */
const published = (row: FileRecord, change: Change): FileRecord => ({
  ...row,
  base: change.content,
  blobId: change.blobId,
  dirty: row.content !== change.content,
  // The branch has moved past everything sent before, so none of it can land any more.
  sent: [],
});

/**
 * Makes files GitHub holds the versions to compare with. Given the head, the copy also moves to it: whatever
 * else was sent can no longer land, because its expected head has passed.
 * @param db - The database.
 * @param onGitHub - The files GitHub holds as they were sent.
 * @param head - The commit the whole copy now matches, or `null` when GitHub also holds changes the device
 * has not seen.
 */
export const settle = (
  db: MokayeDatabase,
  onGitHub: readonly Change[],
  head: string | null,
): Promise<void> =>
  db.transaction("rw", db.files, db.meta, async () => {
    const found = new Map(onGitHub.map((change) => [change.path, change]));
    const rows = await db.files
      .filter((row) => found.has(row.path) || (head !== null && (row.sent?.length ?? 0) > 0))
      .toArray();
    for (const row of rows) {
      const change = found.get(row.path);
      const next = change ? published(row, change) : { ...row };
      if (head !== null) next.sent = [];
      // Deleted here and gone from GitHub: there is nothing left to remember.
      if (next.content === null && next.base === null && head !== null) {
        await db.files.delete(next.path);
      } else await db.files.put(next);
    }
    if (head !== null) await setMeta(db, "headOid", head);
  });
