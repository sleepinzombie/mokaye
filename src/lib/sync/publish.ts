/**
 * @file Publishes what the owner asked for. It knows nothing of buttons or timers, so whatever starts a publish
 * is kept apart from how files are sent. After any failure the branch is read again, because GitHub's error
 * types cannot tell a moved branch from lost access.
 */

import { readHead, type Head } from "@/lib/content-repo/read-head";
import type { GitHubClient } from "@/lib/github/client";
import type { MokayeDatabase } from "@/lib/store/db";
import { getMeta } from "@/lib/store/meta";

import { catchUp } from "./catch-up";
import { firstBatch, readChanges, recordSent, type Change } from "./changes";
import { commitChanges, type Target } from "./commit";
import { withSyncLock } from "./lock";
import { failureOf, type PublishFailure } from "./problem";
import { settle } from "./settle";

export type PublishResult = { ok: true } | { ok: false; reason: PublishFailure };

/** How often a failure that turns out to have moved the branch is tried again. */
const ROUNDS = 3;

/**
 * Sends changes in as many commits as they need.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param target - The repository and branch.
 * @param head - The commit the copy matches.
 * @param changes - What to send.
 * @returns Whether it was all sent. A failure that leaves the branch where it was is thrown.
 */
const send = async (
  client: GitHubClient,
  db: MokayeDatabase,
  target: Target,
  head: string,
  changes: Change[],
): Promise<PublishResult> => {
  let expected = head;
  let pending = changes;
  let round = 0;
  while (pending.length > 0) {
    const batch = firstBatch(pending);
    const sending = await recordSent(db, batch);
    try {
      if (sending.length > 0) {
        expected = await commitChanges(client, target, expected, sending);
        await settle(db, sending, expected);
      }
      pending = pending.slice(batch.length);
    } catch (error) {
      const now: Head | null = await readHead(client, target).catch(() => null);
      if (!now || now.oid === expected) throw error;
      if (!(await catchUp(client, db, target, expected, now))) {
        return { ok: false, reason: "behind" };
      }
      round += 1;
      if (round === ROUNDS) throw error;
      expected = now.oid;
      // The commit may have landed after all; only what GitHub still lacks is sent again.
      const rows = await db.files.bulkGet(pending.map((change) => change.path));
      pending = pending.filter(
        (change, index) => rows[index] && rows[index].blobId !== change.blobId,
      );
    }
  }
  return { ok: true };
};

/**
 * Publishes the changes of some files, or of every file.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param paths - The files to publish; everything that waits when left out.
 * @returns Whether it happened, and why not when it did not. It does not throw.
 * @example
 * await publish(client, db, ["pages/plan--k3f9x2a7qd.md"]); // { ok: true }
 */
export const publish = (
  client: GitHubClient,
  db: MokayeDatabase,
  paths?: readonly string[],
): Promise<PublishResult> =>
  withSyncLock(async (): Promise<PublishResult> => {
    try {
      const [repo, branch, headOid] = await Promise.all([
        getMeta(db, "repo"),
        getMeta(db, "branch"),
        getMeta(db, "headOid"),
      ]);
      if (!repo || !branch || !headOid) return { ok: false, reason: "failed" };
      if ((await readChanges(db, paths)).length === 0) return { ok: true };
      const target = { ...repo, branch };
      const head = await readHead(client, target);
      if (head.oid !== headOid && !(await catchUp(client, db, target, headOid, head))) {
        return { ok: false, reason: "behind" };
      }
      return await send(client, db, target, head.oid, await readChanges(db, paths));
    } catch (error) {
      return { ok: false, reason: failureOf(error) };
    }
  });
