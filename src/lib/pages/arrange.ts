/**
 * @file Reads where a stored page sits, and writes the changes that placing pages makes to other pages.
 */

import type { MokayeDatabase } from "@/lib/store/db";

import { locateFile } from "./find-page";
import { setFrontMatter } from "./front-matter";
import { outsideTrash } from "./in-trash";
import { listPages } from "./list-pages";
import { PAGES_FOLDER } from "./page-path";
import { placeOf, targetsFor, type Place, type Target } from "./place";
import { savePage } from "./save-page";
import { pageTree } from "./tree";

/** A stored page's place, and where it could go. */
export type Arrangement = Place & { id: string; targets: Target[] };

/**
 * Reads the pages of the device.
 * @param db - The database.
 * @returns The files and what a list reads from them.
 */
const readPages = async (db: MokayeDatabase) => {
  const files = await db.files.where("path").startsWith(PAGES_FOLDER).toArray();
  return { files, pages: listPages(files) };
};

/**
 * Reads where a page sits.
 * @param db - The database.
 * @param path - The path the page was last known by.
 * @returns Its place, or `null` when the page is not stored yet or is in the Trash.
 */
export const readArrangement = async (
  db: MokayeDatabase,
  path: string,
): Promise<Arrangement | null> => {
  const file = await locateFile(db, path);
  const { pages } = await readPages(db);
  const shown = outsideTrash(pages);
  const id = shown.find((page) => page.path === file?.path)?.id;
  if (id === undefined) return null;
  const tree = pageTree(shown);
  return { id, ...placeOf(tree, id)!, targets: targetsFor(tree, id) };
};

/**
 * Sets the order key of pages that are not open. One whose front matter is broken is left alone.
 * @param db - The database.
 * @param keys - The key for each page's path.
 */
export const writeOrders = async (
  db: MokayeDatabase,
  keys: ReadonlyMap<string, string>,
): Promise<void> => {
  for (const [path, order] of keys) {
    const loaded = (await db.files.get(path))?.content;
    if (typeof loaded !== "string") continue;
    const edited = setFrontMatter(loaded, "order", order);
    if (edited !== null) await savePage(db, { path, loaded, edited });
  }
};

/**
 * Lists the pages above a page that GitHub has never had, so publishing the page alone would leave it without them.
 * @param db - The database.
 * @param path - The page.
 * @returns Their paths, the nearest first.
 */
export const unpublishedParents = async (db: MokayeDatabase, path: string): Promise<string[]> => {
  const { files, pages } = await readPages(db);
  const rows = new Map(files.map((file) => [file.path, file]));
  const byId = new Map(pages.map((page) => [page.id, page]));
  const found: string[] = [];
  const seen = new Set<string>();
  let page = pages.find((entry) => entry.path === path);
  while (page) {
    seen.add(page.id);
    page = seen.has(page.parent) ? undefined : byId.get(page.parent);
    if (page && rows.get(page.path)?.base === null) found.push(page.path);
  }
  return found;
};
