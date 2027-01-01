/**
 * @file Lists the pages among the files of the local copy, with what each one shows.
 * Files written or copied by hand are listed too, whatever is missing or broken in them.
 */

import { readFrontMatter, splitPage } from "./front-matter";
import { idFromPath } from "./page-id";
import { isPagePath, nameFromPath } from "./page-path";

/** What a list shows of a page. */
export type PageSummary = {
  id: string;
  path: string;
  /** The title, or an empty string when the page has none and nothing else can name it. */
  title: string;
  icon: string | null;
  /** When it was last edited, in milliseconds since 1970, or `null` when the page does not say. */
  updated: number | null;
  /** The id of the page it sits under, or an empty string. */
  parent: string;
  /** Its place among its siblings, or an empty string when it was never given one. */
  order: string;
  /** When it was moved to the Trash, as the file says it, or an empty string. */
  trashed: string;
  /** When it was made, in milliseconds since 1970, or `null` when the page does not say. */
  created: number | null;
};

/** The parts of a stored file that listing needs. `null` content is a file deleted on this device. */
export type PageFile = { path: string; content: string | null };

type Read = Omit<PageSummary, "id"> & { ownId: string };

/**
 * Finds a name for a page whose front matter gives none: the heading the body starts with, then the
 * words of the file name.
 * @param path - The page's path.
 * @param body - The page's body.
 * @returns The name.
 */
const fallbackTitle = (path: string, body: string): string =>
  /^\s*#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*(?:\r?\n|$)/.exec(body)?.[1] ?? nameFromPath(path);

/**
 * Reads what a list needs from one page.
 * @param path - The page's path.
 * @param content - The page's text.
 * @returns The title, the icon and the id written in the file, empty when there is none.
 */
const readPage = (path: string, content: string): Read => {
  const { texts } = readFrontMatter(content);
  return {
    path,
    title: texts.title ?? fallbackTitle(path, splitPage(content).body),
    icon: texts.icon?.trim() || null,
    updated: Date.parse(texts.updated ?? "") || null,
    parent: texts.parent?.trim() ?? "",
    order: texts.order?.trim() ?? "",
    trashed: texts.trashed?.trim() ?? "",
    created: Date.parse(texts.created ?? "") || null,
    ownId: texts.id?.trim() ?? "",
  };
};

/**
 * Orders pages for giving out ids: the file named after its id comes first, then by path. When a page was
 * copied by hand, the original keeps the id on every device.
 * @param a - One page.
 * @param b - The other page.
 * @returns A negative number when `a` comes first.
 */
const byClaim = (a: Read, b: Read): number => {
  const claims = [a, b].map((page) => Number(page.path.endsWith(`--${page.ownId}.md`)));
  return (claims[1] ?? 0) - (claims[0] ?? 0) || (a.path < b.path ? -1 : 1);
};

/**
 * Lists the pages.
 * @param files - The files of the local copy; the ones that are not pages are left out.
 * @returns The pages, the one edited last first, then the ones with no date by title. No two share an id.
 */
export const listPages = (files: readonly PageFile[]): PageSummary[] => {
  const read = files.flatMap(({ path, content }) =>
    content !== null && isPagePath(path) ? [readPage(path, content)] : [],
  );
  const taken = new Set<string>();
  const pages = read.sort(byClaim).map(({ ownId, ...page }) => {
    const id = ownId === "" || taken.has(ownId) ? idFromPath(page.path) : ownId;
    taken.add(id);
    return { id, ...page };
  });
  const order = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
  return pages.sort(
    (a, b) =>
      (b.updated ?? 0) - (a.updated ?? 0) ||
      order.compare(a.title, b.title) ||
      (a.path < b.path ? -1 : 1),
  );
};
