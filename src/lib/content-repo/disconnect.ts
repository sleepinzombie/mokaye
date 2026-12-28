/**
 * @file Disconnects this device from its repository: the files and settings of the copy are removed
 * and the next start lists the repositories instead of picking the only one. Nothing on GitHub is
 * touched. A copy with changes that were not sent to GitHub is never removed, because those changes
 * exist nowhere else.
 */

import type { MokayeDatabase } from "@/lib/store/db";
import { setMeta } from "@/lib/store/meta";
import { withSyncLock } from "@/lib/sync/lock";

/** What disconnecting did: it happened, or it was refused because of unsent changes. */
export type DisconnectResult = { disconnected: true } | { disconnected: false; unsent: number };

/**
 * Removes the local copy of the repository, unless it holds changes that were not sent.
 * @param db - The database.
 * @returns Whether it was disconnected, and the number of files with unsent changes when it was not.
 * @example
 * await disconnectRepo(db); // { disconnected: true }
 */
export const disconnectRepo = (db: MokayeDatabase): Promise<DisconnectResult> =>
  // A sync under way would otherwise put files back into the emptied copy.
  withSyncLock(() =>
    db.transaction("rw", db.files, db.meta, async (): Promise<DisconnectResult> => {
      const unsent = await db.files.filter((file) => file.dirty).count();
      if (unsent > 0) return { disconnected: false, unsent };
      await db.files.clear();
      await db.meta.clear();
      await setMeta(db, "choosing", true);
      return { disconnected: true };
    }),
  );
