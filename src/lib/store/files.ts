/**
 * @file Reading and writing the files of the local copy. A downloaded file is stored with its text in
 * both `content` and `base`, so the first edit has the version GitHub gave to merge against.
 */

import type { FileRecord, MokayeDatabase } from "./db";

/** A file as GitHub delivered it. */
export type DownloadedFile = { path: string; text: string; blobId: string };

/**
 * Saves a batch of downloaded files in one transaction. A file already on the device is replaced only
 * when it has no unsent edits, so a download never overwrites work that has not been pushed.
 * @param db - The database.
 * @param files - The files to store.
 * @returns How many were written.
 */
export const saveDownloadedBatch = (
  db: MokayeDatabase,
  files: readonly DownloadedFile[],
): Promise<number> =>
  db.transaction("rw", db.files, async () => {
    const existing = await db.files.bulkGet(files.map((file) => file.path));
    const records: FileRecord[] = files.flatMap((file, index) =>
      existing[index]?.dirty
        ? []
        : [
            {
              path: file.path,
              content: file.text,
              base: file.text,
              dirty: false,
              blobId: file.blobId,
            },
          ],
    );
    await db.files.bulkPut(records);
    return records.length;
  });

/**
 * Reads one file.
 * @param db - The database.
 * @param path - The path in the repository.
 * @returns The file, or `undefined` when the device does not hold it.
 */
export const getFile = (db: MokayeDatabase, path: string): Promise<FileRecord | undefined> =>
  db.files.get(path);

/**
 * Counts the files on the device.
 * @param db - The database.
 * @returns The number of files.
 */
export const countFiles = (db: MokayeDatabase): Promise<number> => db.files.count();
