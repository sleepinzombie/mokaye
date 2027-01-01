/**
 * @file Publishes what the owner asked for, after bringing in what GitHub has that the device has not. It knows nothing of buttons or timers, so whatever starts a publish
 * is kept apart from how files are sent. After any failure the branch is read again, because GitHub's error
 * types cannot tell a moved branch from lost access.
 */

import { readHead, type Head } from "@/lib/content-repo/read-head";
import type { GitHubClient } from "@/lib/github/client";
import type { MokayeDatabase } from "@/lib/store/db";
import { getMeta, setMeta } from "@/lib/store/meta";

import { whilePublishing } from "./activity";
import { bringIn } from "./bring-in";
import { firstBatch, readChanges, recordSent, type Change } from "./changes";
import { commitChanges, type Target } from "./commit";
import { dueFiles, keepUnsent, markDue } from "./delete-due";
import { deviceName } from "./device-name";
import { withSyncLock } from "./lock";
import { failureOf, type PublishFailure } from "./problem";
import { recordPublish } from "./record";
import { settle } from "./settle";

export type PublishResult = { ok: true } | { ok: false; reason: PublishFailure };

/** How often a failure that turns out to have moved the branch is tried again. */
const ROUNDS = 3;

/**
 * Sends changes in as many commits as they need. When the branch turns out to have moved, what moved it is
 * brought in and what still waits is sent on top.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param target - The repository and branch.
 * @param head - The commit the files left to send are up to date with.
 * @param changes - What to send.
 * @param left - The files that could not be brought in, which are not sent.
 * @returns Whether it was all sent. A failure that leaves the branch where it was is thrown.
 */
const send = async (
  client: GitHubClient,
  db: MokayeDatabase,
  target: Target,
  head: string,
  changes: Change[],
  left: ReadonlySet<string>,
): Promise<PublishResult> => {
  let expected = head;
  let pending = changes;
  let skipped = left;
  let round = 0;
  while (pending.length > 0) {
    const batch = firstBatch(pending);
    const sending = await recordSent(
      db,
      batch.filter((change) => !skipped.has(change.path)),
    );
    try {
      if (sending.length > 0) {
        expected = await commitChanges(client, target, expected, sending, await deviceName(db));
        // The copy matches the new commit only when nothing of the one before was left out.
        await settle(db, sending, skipped.size === 0 ? expected : null);
        await setMeta(db, "publishedAt", Date.now());
      }
      pending = pending.slice(batch.length);
    } catch (error) {
      const now: Head | null = await readHead(client, target).catch(() => null);
      if (!now || now.oid === expected) throw error;
      const brought = await bringIn(client, db, target, now);
      if (!brought) return { ok: false, reason: "newer" };
      round += 1;
      if (round === ROUNDS) throw error;
      expected = now.oid;
      skipped = brought.skipped;
      // The commit may have landed after all; only what GitHub still lacks is sent again. A delete waits for the next
      // publish, because what arrived may be an edit that keeps its page and the pages deleted with it.
      const still = await readChanges(
        db,
        pending.map((change) => change.path),
      );
      pending = still.filter((change) => change.content !== null);
    }
  }
  const held = changes.some((change) => skipped.has(change.path));
  return held ? { ok: false, reason: "unmerged" } : { ok: true };
};

/**
 * Brings in what is missing and sends the changes. Publishing everything also deletes what has been in the Trash
 * long enough.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param paths - The files to publish; everything that waits when left out.
 * @returns Whether it happened, and why not when it did not. It does not throw.
 */
const attempt = async (
  client: GitHubClient,
  db: MokayeDatabase,
  paths?: readonly string[],
): Promise<PublishResult> => {
  try {
    const [repo, branch, headOid] = await Promise.all([
      getMeta(db, "repo"),
      getMeta(db, "branch"),
      getMeta(db, "headOid"),
    ]);
    if (!repo || !branch || !headOid) return { ok: false, reason: "failed" };
    const due = paths ? [] : await dueFiles(db);
    if (due.length === 0 && (await readChanges(db, paths)).length === 0) return { ok: true };
    const target = { ...repo, branch };
    const head = await readHead(client, target);
    const brought = head.oid === headOid ? undefined : await bringIn(client, db, target, head);
    if (brought === null) return { ok: false, reason: "newer" };
    // Worked out again after bringing in, so that an edit made elsewhere keeps its page.
    const marked = paths ? [] : await markDue(db);
    try {
      const changes = await readChanges(db, paths);
      return await send(client, db, target, head.oid, changes, brought?.skipped ?? new Set());
    } finally {
      await keepUnsent(db, marked);
    }
  } catch (error) {
    return { ok: false, reason: failureOf(error) };
  }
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
  whilePublishing(() =>
    withSyncLock(async (): Promise<PublishResult> => {
      const result = await attempt(client, db, paths);
      await recordPublish(db, result.ok ? null : result.reason);
      return result;
    }),
  );
