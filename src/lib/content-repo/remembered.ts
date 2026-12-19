/**
 * @file Remembers which repository this device follows. The choice is stored in the local database
 * with the rest of the device's data, not in local storage, so one wipe removes it.
 */

import type { MokayeDatabase } from "@/lib/store/db";
import { getMeta } from "@/lib/store/meta";

/**
 * Stores the chosen repository, its branch and its format version together.
 * @param db - The database.
 * @param repo - The repository's owner and name.
 * @param repo.owner - The owner.
 * @param repo.name - The repository name.
 * @param branch - The branch the copy follows.
 * @param formatVersion - The format version found in the repository.
 */
export const rememberRepo = async (
  db: MokayeDatabase,
  repo: { owner: string; name: string },
  branch: string,
  formatVersion: number,
): Promise<void> => {
  await db.meta.bulkPut([
    { key: "repo", value: { owner: repo.owner, name: repo.name } },
    { key: "branch", value: branch },
    { key: "formatVersion", value: formatVersion },
  ]);
};

/**
 * Reads the repository this device follows.
 * @param db - The database.
 * @returns The owner and name, or `null` when none was chosen or the database cannot be read.
 */
export const readRememberedRepo = async (
  db: MokayeDatabase,
): Promise<{ owner: string; name: string } | null> => {
  try {
    return (await getMeta(db, "repo")) ?? null;
  } catch {
    return null;
  }
};
