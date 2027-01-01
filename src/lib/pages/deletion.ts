/**
 * @file Says what deleting a page in the Trash for good would take: which files, and what of them GitHub does not
 * have.
 */

import type { FileRecord, MokayeDatabase } from "@/lib/store/db";

import { childrenOf, withSubpages } from "./expired";
import { readFrontMatter, splitPage } from "./front-matter";
import { listPages } from "./list-pages";
import { PAGES_FOLDER } from "./page-path";

/** What of the pages GitHub does not have: nothing, their latest changes, or a page altogether. */
export type Unsent = "none" | "changes" | "never";

/** What a delete would take. */
export type Deletion = {
  title: string;
  /** How many pages are under it. */
  subpages: number;
  unsent: Unsent;
  /** The files of the page and of those under it, as they are now. */
  rows: FileRecord[];
};

/**
 * Gives what a page says apart from its being in the Trash.
 * @param text - The page.
 * @returns Its other details and its body.
 */
const written = (text: string): string => {
  const { trashed, updated, ...details } = readFrontMatter(text).values;
  void trashed;
  void updated;
  return JSON.stringify([details, splitPage(text).body]);
};

/**
 * Tells whether a file holds something GitHub does not. Being moved to the Trash does not count.
 * @param row - The file.
 * @returns Whether something would be lost with it.
 */
const hasMore = (row: FileRecord): boolean =>
  row.base === null || written(row.content ?? "") !== written(row.base);

/**
 * Reads what deleting a page would take.
 * @param db - The database.
 * @param id - The page's id.
 * @returns The page's deletion, or `null` when it is not in the Trash.
 */
export const readDeletion = async (db: MokayeDatabase, id: string): Promise<Deletion | null> => {
  const files = await db.files.where("path").startsWith(PAGES_FOLDER).toArray();
  const pages = listPages(files);
  const page = pages.find((entry) => entry.id === id);
  if (!page || page.trashed === "") return null;
  const group = withSubpages(childrenOf(pages), page);
  const paths = new Set(group.map((entry) => entry.path));
  const rows = files.filter((file) => paths.has(file.path));
  const root = rows.find((row) => row.path === page.path)!;
  const unsent = root.base === null ? "never" : rows.some(hasMore) ? "changes" : "none";
  return { title: page.title, subpages: group.length - 1, unsent, rows };
};
