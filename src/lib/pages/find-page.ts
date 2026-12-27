/**
 * @file Finds the stored file of a page. A page is asked for by its id, but files are stored by path, and the path
 * of a page that was never published still follows its title.
 */

import type { FileRecord, MokayeDatabase } from "@/lib/store/db";

import { readFrontMatter } from "./front-matter";
import { listPages } from "./list-pages";
import { PAGES_FOLDER } from "./page-path";

const ID_SUFFIX = /--[a-z0-9]{10}\.md$/;

/**
 * Finds a page's file by the path it had, or by the id at the end of that path when it was renamed since.
 * @param db - The database.
 * @param path - The path the page was last known by.
 * @returns The file, or `undefined` when the device does not hold it.
 */
export const locateFile = async (
  db: MokayeDatabase,
  path: string,
): Promise<FileRecord | undefined> => {
  const file = await db.files.get(path);
  const suffix = ID_SUFFIX.exec(path)?.[0];
  if (file || suffix === undefined) return file;
  return db.files
    .where("path")
    .startsWith(PAGES_FOLDER)
    .filter((other) => other.path.endsWith(suffix))
    .first();
};

/**
 * Finds a page by its id. A file named after its id is found without reading the others.
 * @param db - The database.
 * @param id - The id, as the page's address gives it.
 * @returns The page's path and text, or `null` when there is no such page on the device.
 */
export const findPage = async (
  db: MokayeDatabase,
  id: string,
): Promise<{ path: string; content: string } | null> => {
  const named = await db.files
    .where("path")
    .startsWith(PAGES_FOLDER)
    .and((file) => file.path.endsWith(`--${id}.md`))
    .first();
  if (named && named.content !== null && readFrontMatter(named.content).texts.id === id) {
    return { path: named.path, content: named.content };
  }
  const files = await db.files.where("path").startsWith(PAGES_FOLDER).toArray();
  const page = listPages(files).find((entry) => entry.id === id);
  const content = files.find((file) => file.path === page?.path)?.content ?? null;
  return page && content !== null ? { path: page.path, content } : null;
};
