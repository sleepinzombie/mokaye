/**
 * @file Brings in changes from other devices. It never commits, so it can run whenever the app likes.
 */

import { readHead } from "@/lib/content-repo/read-head";
import type { GitHubClient } from "@/lib/github/client";
import type { MokayeDatabase } from "@/lib/store/db";
import { getMeta } from "@/lib/store/meta";

import type { Brought } from "./bring-in";
import { isHeld } from "./held";
import { withSyncLock } from "./lock";
import { failureOf } from "./problem";
import { recordCheck } from "./record";

/**
 * Brings the copy up to date, when the branch has moved and the first download is done.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param held - Tells whether a file is being typed in.
 * @returns What was left behind, or `null` when there was nothing to do or nothing may be done. A failure to
 * reach GitHub is thrown.
 */
export const pullChanges = (
  client: GitHubClient,
  db: MokayeDatabase,
  held: (path: string) => boolean = isHeld,
): Promise<Brought | null> =>
  withSyncLock(async () => {
    const [repo, branch, headOid] = await Promise.all([
      getMeta(db, "repo"),
      getMeta(db, "branch"),
      getMeta(db, "headOid"),
    ]);
    if (!repo || !branch || !headOid) return null;
    try {
      const head = await readHead(client, { ...repo, branch });
      let brought: Brought | null = null;
      if (head.oid !== headOid) {
        // Merging is most of the code, and is only needed once something has changed.
        const { bringIn } = await import("./bring-in");
        brought = await bringIn(client, db, repo, head, held);
        if (brought === null) {
          await recordCheck(db, "newer");
          return null;
        }
      }
      await recordCheck(db, null);
      return brought;
    } catch (error) {
      await recordCheck(db, failureOf(error));
      throw error;
    }
  });
