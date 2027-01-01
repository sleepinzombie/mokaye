/**
 * @file Reads the pages on this device as a tree, with what each row shows.
 */

import { needsChoice } from "@/lib/merge/conflicts";
import type { MokayeDatabase } from "@/lib/store/db";

import { editedLabel } from "./edited";
import { dueList } from "./due-list";
import { outsideTrash } from "./in-trash";
import { listPages } from "./list-pages";
import { PAGES_FOLDER } from "./page-path";
import { storedFavourites } from "./read-favourites";
import { pageTree, type PageNode } from "./tree";
import type { TreeItem } from "./tree-item";

/** What the list screen and the sidebar show. */
export type Library = {
  items: TreeItem[];
  /** The favourite pages that are on this device, in the order they were added, without their subpages. */
  favourites: TreeItem[];
  /** How many pages were moved to the Trash. */
  trashed: number;
  /** How many files have changes GitHub does not have, pages and others. */
  waiting: number;
};

/**
 * Reads the pages.
 * @param db - The database.
 * @param now - The time, to say when each page was edited.
 * @returns The tree and how much waits to be published.
 */
export const readLibrary = async (db: MokayeDatabase, now: Date = new Date()): Promise<Library> => {
  const files = await db.files.where("path").startsWith(PAGES_FOLDER).toArray();
  const dirty = await db.files.filter((file) => file.dirty).count();
  const byPath = new Map(files.map((file) => [file.path, file]));
  const found = new Map<string, TreeItem>();
  /**
   * Turns branches of the tree into rows.
   * @param nodes - The branches.
   * @returns The rows.
   */
  const rows = (nodes: readonly PageNode[]): TreeItem[] =>
    nodes.map(({ page: { id, path, title, icon, updated }, children }) => {
      const item = {
        id,
        title,
        icon,
        edited: editedLabel(updated, now),
        unpublished: byPath.get(path)?.dirty ?? false,
        needsChoice: needsChoice(byPath.get(path)?.content ?? ""),
        children: rows(children),
      };
      found.set(id, item);
      return item;
    });
  const pages = listPages(files);
  const items = rows(pageTree(outsideTrash(pages)));
  const trashed = pages.filter((page) => page.trashed !== "").length;
  const favourites = (await storedFavourites(db)).flatMap((id) => {
    const item = found.get(id);
    return item ? [{ ...item, children: [] }] : [];
  });
  // A page that is due to be deleted waits for Publish all like any change.
  const waiting = dirty + (await dueList(files, pages, now.getTime())).length;
  return { items, favourites, trashed, waiting };
};
