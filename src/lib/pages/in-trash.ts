/**
 * @file Says which pages are out of sight because of the Trash. It imports nothing that writes, so the list screen can
 * use it without downloading the code that saves and merges.
 */

import type { PageSummary } from "./list-pages";

/** Whether a page was moved to the Trash itself, or sits under one that was. */
export type TrashState = "self" | "under" | null;

/**
 * Says where a page stands.
 * @param byId - Every page by its id.
 * @param page - The page.
 * @returns Whether it or a page above it is in the Trash.
 */
export const stateOf = (byId: ReadonlyMap<string, PageSummary>, page: PageSummary): TrashState => {
  if (page.trashed !== "") return "self";
  const seen = new Set([page.id]);
  let above = byId.get(page.parent);
  while (above && !seen.has(above.id)) {
    if (above.trashed !== "") return "under";
    seen.add(above.id);
    above = byId.get(above.parent);
  }
  return null;
};

/**
 * Keeps the pages that are not in the Trash and not under a page that is.
 * @param pages - Every page.
 * @returns The pages to show.
 */
export const outsideTrash = (pages: readonly PageSummary[]): PageSummary[] => {
  const byId = new Map(pages.map((page) => [page.id, page]));
  return pages.filter((page) => stateOf(byId, page) === null);
};
