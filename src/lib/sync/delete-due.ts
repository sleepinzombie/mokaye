/**
 * @file Deletes the pages that are due, as part of publishing everything. The files are marked deleted just before
 * they are sent, and given back when they were not, so a page can be restored until GitHub has deleted it.
 */

import { duePages } from "@/lib/pages/expired";
import { PAGES_FOLDER } from "@/lib/pages/page-path";
import type { MokayeDatabase } from "@/lib/store/db";
import { deleteFile } from "@/lib/store/files";

/**
 * Lists the files that are due to be deleted.
 * @param db - The database.
 * @returns Their paths.
 */
export const dueFiles = async (db: MokayeDatabase): Promise<string[]> =>
  duePages(await db.files.where("path").startsWith(PAGES_FOLDER).toArray()).pages.map(
    (page) => page.path,
  );

/**
 * Marks what is due as deleted, to be sent with the other changes.
 * @param db - The database.
 * @returns The files that were marked.
 */
export const markDue = (db: MokayeDatabase): Promise<string[]> =>
  db.transaction("rw", db.files, async () => {
    const paths = await dueFiles(db);
    for (const path of paths) await deleteFile(db, path);
    return paths;
  });

/**
 * Gives back the files whose delete GitHub does not have. One that did arrive after all is found gone at the next look.
 * @param db - The database.
 * @param marked - The files that were marked.
 */
export const keepUnsent = (db: MokayeDatabase, marked: readonly string[]): Promise<void> =>
  db.transaction("rw", db.files, async () => {
    for (const path of marked) {
      const row = await db.files.get(path);
      if (row?.content !== null || row.base === null) continue;
      await db.files.put({ ...row, content: row.base, dirty: false });
    }
  });
