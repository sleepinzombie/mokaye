/**
 * @file The Trash. A page is moved there by the `trashed` time in its front matter, and the pages under it go out of
 * sight with it without being changed, so bringing it back brings them back too.
 */

import type { MokayeDatabase } from "@/lib/store/db";

import { editedLabel } from "./edited";
import { childrenOf, duePages, withSubpages } from "./expired";
import { locateFile } from "./find-page";
import { setFrontMatter } from "./front-matter";
import { stateOf, type TrashState } from "./in-trash";
import { listPages, type PageSummary } from "./list-pages";
import { PAGES_FOLDER } from "./page-path";
import { savePage } from "./save-page";

/** A page in the Trash, as its list shows it. */
export type TrashedRow = {
  id: string;
  title: string;
  icon: string | null;
  /** When it was moved there, in words, or an empty string when the page does not say. */
  moved: string;
  /** How many pages are under it. */
  subpages: number;
  /** Whether the next publish of everything deletes it. */
  due: boolean;
};

/**
 * Reads the pages of the device.
 * @param db - The database.
 * @returns What a list reads from them.
 */
const readPages = async (db: MokayeDatabase): Promise<PageSummary[]> =>
  listPages(await db.files.where("path").startsWith(PAGES_FOLDER).toArray());

/**
 * Reads whether a page is in the Trash.
 * @param db - The database.
 * @param path - The path the page was last known by.
 * @returns Where it stands; `null` also for a page that is not stored yet.
 */
export const trashStateOf = async (db: MokayeDatabase, path: string): Promise<TrashState> => {
  const file = await locateFile(db, path);
  const pages = await readPages(db);
  const page = pages.find((entry) => entry.path === file?.path);
  return page ? stateOf(new Map(pages.map((entry) => [entry.id, entry])), page) : null;
};

/**
 * Reads what was moved to the Trash.
 * @param db - The database.
 * @param now - The time, to say when each page was moved and whether it is due.
 * @returns The pages, the last moved first.
 */
export const readTrash = async (
  db: MokayeDatabase,
  now: Date = new Date(),
): Promise<TrashedRow[]> => {
  const files = await db.files.where("path").startsWith(PAGES_FOLDER).toArray();
  const pages = listPages(files);
  const under = childrenOf(pages);
  const { roots } = duePages(files, now.getTime());
  return pages
    .filter((page) => page.trashed !== "")
    .sort((a, b) => (Date.parse(b.trashed) || 0) - (Date.parse(a.trashed) || 0))
    .map((page) => ({
      ...{ id: page.id, title: page.title, icon: page.icon },
      moved: editedLabel(Date.parse(page.trashed) || null, now),
      subpages: withSubpages(under, page).length - 1,
      due: roots.has(page.id),
    }));
};

/**
 * Brings a page back. One whose parent is still in the Trash goes to the top level, where it can be seen. A page
 * whose front matter is broken is left alone.
 * @param db - The database.
 * @param id - The page's id.
 */
export const restorePage = async (db: MokayeDatabase, id: string): Promise<void> => {
  const pages = await readPages(db);
  const page = pages.find((entry) => entry.id === id);
  const loaded = page && (await db.files.get(page.path))?.content;
  if (!page || typeof loaded !== "string") return;
  const byId = new Map(pages.map((entry) => [entry.id, entry]));
  const stranded = stateOf(byId, { ...page, trashed: "" }) === "under";
  const changes = [
    ...(page.trashed === "" ? [] : [["trashed", ""] as const]),
    ...(stranded ? [["parent", ""] as const, ...(page.order ? [["order", ""] as const] : [])] : []),
  ];
  const edited = changes.reduce<string | null>(
    (text, [key, value]) => text && setFrontMatter(text, key, value),
    loaded,
  );
  if (edited !== null) await savePage(db, { path: page.path, loaded, edited });
};
