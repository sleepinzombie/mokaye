/**
 * @file Keeps track of how long each file has had changes GitHub does not have, whichever part of the app
 * changed it.
 */

import type { FileRecord, MokayeDatabase } from "./db";

/**
 * Stamps a file when it starts to differ from GitHub's, and clears the stamp when it no longer does.
 * @param db - The database.
 */
export const trackWaiting = (db: MokayeDatabase): void => {
  db.files.hook("creating", (_path, file) => {
    if (file.dirty) file.since ??= Date.now();
  });
  db.files.hook("updating", (changes, _path, file) => {
    const next = { ...file, ...(changes as Partial<FileRecord>) };
    return { since: next.dirty ? (file.since ?? next.since ?? Date.now()) : undefined };
  });
};
