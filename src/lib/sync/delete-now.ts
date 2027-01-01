/**
 * @file Deletes a page in the Trash for good, at once, with the pages under it. The newest version is brought in first,
 * so that an edit made on another device keeps the pages, and nothing on this device changes unless GitHub has the
 * delete.
 */

import { readHead } from "@/lib/content-repo/read-head";
import { listRepoFiles } from "@/lib/content-repo/tree-files";
import type { GitHubClient } from "@/lib/github/client";
import { readDeletion } from "@/lib/pages/deletion";
import type { FileRecord, MokayeDatabase } from "@/lib/store/db";
import { getMeta, setMeta } from "@/lib/store/meta";

import { whilePublishing } from "./activity";
import { bringIn } from "./bring-in";
import { commitChanges, type Target } from "./commit";
import { deviceName } from "./device-name";
import { withSyncLock } from "./lock";
import { failureOf, type PublishFailure } from "./problem";

/** Why a delete did not happen. `changed` is a page that another device changed meanwhile. */
export type DeleteResult = { ok: true } | { ok: false; reason: PublishFailure | "changed" };

/**
 * Writes out what the files hold, to tell whether they are still what was confirmed.
 * @param rows - The files.
 * @returns Their paths and texts.
 */
const held = (rows: readonly FileRecord[]): string =>
  JSON.stringify(
    rows.map(({ path, content }) => [path, content]).sort(([a], [b]) => (a! < b! ? -1 : 1)),
  );

/**
 * Commits the delete of the files GitHub has. A reply can be lost after the commit was made, so after a failure the
 * branch is read again.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param target - The repository and branch.
 * @param head - The commit the files are up to date with.
 * @param paths - The files to delete.
 * @returns The commit that no longer has them.
 */
const commitDelete = async (
  client: GitHubClient,
  db: MokayeDatabase,
  target: Target,
  head: string,
  paths: readonly string[],
): Promise<string> => {
  const changes = paths.map((path) => ({ path, content: null, blobId: null }));
  try {
    return await commitChanges(client, target, head, changes, await deviceName(db));
  } catch (error) {
    const now = await readHead(client, target).catch(() => null);
    if (!now || now.oid === head) throw error;
    const left = new Set((await listRepoFiles(client, target, now.tree)).map((file) => file.path));
    if (paths.some((path) => left.has(path))) throw error;
    return now.oid;
  }
};

/**
 * Brings in the newest version, deletes what is on GitHub and then what is on the device.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param id - The page's id.
 * @returns Whether it was deleted.
 */
const attempt = async (
  client: GitHubClient,
  db: MokayeDatabase,
  id: string,
): Promise<DeleteResult> => {
  const confirmed = await readDeletion(db, id);
  if (!confirmed) return { ok: false, reason: "changed" };
  const [repo, branch, headOid] = await Promise.all([
    getMeta(db, "repo"),
    getMeta(db, "branch"),
    getMeta(db, "headOid"),
  ]);
  if (!repo || !branch || !headOid) return { ok: false, reason: "failed" };
  const target = { ...repo, branch };
  const head = await readHead(client, target);
  const brought = head.oid === headOid ? undefined : await bringIn(client, db, target, head);
  if (brought === null) return { ok: false, reason: "newer" };
  const now = await readDeletion(db, id);
  if (!now || held(now.rows) !== held(confirmed.rows)) return { ok: false, reason: "changed" };
  const paths = now.rows.map((row) => row.path);
  if (paths.some((path) => brought?.skipped.has(path))) return { ok: false, reason: "unmerged" };
  const sent = now.rows.filter((row) => row.base !== null).map((row) => row.path);
  const oid = sent.length > 0 ? await commitDelete(client, db, target, head.oid, sent) : null;
  await db.files.bulkDelete(paths);
  // The copy matches the new commit only when nothing of the one before was left out.
  if (oid && !brought?.skipped.size) await setMeta(db, "headOid", oid);
  return { ok: true };
};

/**
 * Deletes a page in the Trash and the pages under it, here and on GitHub.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param id - The page's id.
 * @returns Whether it happened, and why not when it did not. It does not throw.
 */
export const deleteNow = (
  client: GitHubClient,
  db: MokayeDatabase,
  id: string,
): Promise<DeleteResult> =>
  whilePublishing(() =>
    withSyncLock(async (): Promise<DeleteResult> => {
      try {
        return await attempt(client, db, id);
      } catch (error) {
        return { ok: false, reason: failureOf(error) };
      }
    }),
  );
