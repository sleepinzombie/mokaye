/**
 * @file Reading and writing what the device remembers about the repository it follows: which
 * repository, its branch, the commit the copy was last brought up to date with, and the content
 * format version. The values live in the database, not in local storage, so one wipe clears them.
 */

import type { MetaValues, MokayeDatabase } from "./db";

/**
 * Reads one setting.
 * @param db - The database.
 * @param key - The setting's name.
 * @returns The value, or `undefined` when it was never set.
 */
export const getMeta = async <K extends keyof MetaValues>(
  db: MokayeDatabase,
  key: K,
): Promise<MetaValues[K] | undefined> =>
  (await db.meta.get(key))?.value as MetaValues[K] | undefined;

/**
 * Writes one setting.
 * @param db - The database.
 * @param key - The setting's name.
 * @param value - The value to remember.
 */
export const setMeta = async <K extends keyof MetaValues>(
  db: MokayeDatabase,
  key: K,
  value: MetaValues[K],
): Promise<void> => {
  await db.meta.put({ key, value } as Parameters<typeof db.meta.put>[0]);
};

/**
 * Forgets the followed repository and everything stored for it, so another one can be chosen.
 * @param db - The database.
 */
export const clearRepository = async (db: MokayeDatabase): Promise<void> => {
  await db.transaction("rw", db.files, db.meta, async () => {
    await db.files.clear();
    await db.meta.clear();
  });
};
