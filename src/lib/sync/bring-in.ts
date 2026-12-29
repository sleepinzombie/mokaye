/**
 * @file Brings the local copy up to the head of the branch: takes what changed, merges it with edits made here
 * and leaves what cannot be taken yet. The commit the copy matches moves only when every file of it is stored,
 * because a publish from an older commit is refused and one from a newer commit would overwrite what was left.
 */

import type { Head } from "@/lib/content-repo/read-head";
import type { GitHubClient } from "@/lib/github/client";
import { pageTimestamp } from "@/lib/pages/timestamp";
import type { MokayeDatabase } from "@/lib/store/db";
import { setMeta } from "@/lib/store/meta";

import { ancestorOf } from "./ancestor";
import { applyIncoming, type Applied } from "./apply-incoming";
import { authorOf } from "./commit";
import { deviceName } from "./device-name";
import { readIncoming, type Repo } from "./incoming";
import { settle } from "./settle";

/** What was left behind. */
export type Brought = {
  /** Files that could not be merged or read, which must not be sent. */
  skipped: Set<string>;
  /** Files left because they are being typed in. */
  held: Set<string>;
};

/**
 * Brings in a commit.
 * @param client - The GitHub client.
 * @param db - The database.
 * @param repo - The repository.
 * @param head - The head of the branch.
 * @param held - Tells whether a file is being typed in.
 * @returns What was left behind, or `null` when the repository is in a format this app must not touch.
 */
export const bringIn = async (
  client: GitHubClient,
  db: MokayeDatabase,
  repo: Repo,
  head: Head,
  held: (path: string) => boolean = () => false,
): Promise<Brought | null> => {
  const incoming = await readIncoming(client, db, repo, head);
  if (incoming === null) return null;
  const local = { device: await deviceName(db), at: pageTimestamp(new Date()) };
  const remote = { device: authorOf(head.message), at: pageTimestamp(new Date(head.date)) };
  const left = { skipped: new Set<string>(), held: new Set<string>() };
  for (const file of incoming) {
    let applied: Applied;
    try {
      const row = await db.files.get(file.path);
      const ancestor = await ancestorOf(client, repo, head.oid, row, file);
      applied = await applyIncoming(db, file, { ancestor, local, remote, held });
    } catch {
      // One file that cannot be taken in must not stop the rest; it is tried again next time.
      applied = "skipped";
    }
    if (applied !== "applied") left[applied].add(file.path);
  }
  await setMeta(db, "left", [...left.skipped]);
  if (left.skipped.size + left.held.size === 0) await settle(db, [], head.oid);
  return left;
};
