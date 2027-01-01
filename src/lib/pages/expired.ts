/**
 * @file Says which pages have been in the Trash long enough to be deleted. A page goes together with the pages under
 * it, and only when all of them were left alone for that long and GitHub holds each as it is here, so an edit keeps
 * them all and Git's history can bring any of them back.
 */

import { needsChoice } from "@/lib/merge/conflicts";
import type { FileRecord } from "@/lib/store/db";

import { listPages, type PageSummary } from "./list-pages";

/** How long a page stays in the Trash, in days. */
export const KEEP_DAYS = 30;

const KEEP = KEEP_DAYS * 24 * 60 * 60 * 1000;

/** What is due. */
export type Due = {
  /** The pages moved to the Trash that are due, by id. */
  roots: ReadonlySet<string>;
  /** The pages to delete: those and the ones under them. */
  pages: PageSummary[];
};

/**
 * Gathers a page and everything under it.
 * @param under - The pages under each id.
 * @param root - The page.
 * @returns The page first, then those under it.
 */
export const withSubpages = (
  under: ReadonlyMap<string, readonly PageSummary[]>,
  root: PageSummary,
): PageSummary[] => {
  const found = [root];
  const seen = new Set([root.id]);
  for (const page of found) {
    for (const child of under.get(page.id) ?? []) {
      if (seen.has(child.id)) continue;
      seen.add(child.id);
      found.push(child);
    }
  }
  return found;
};

/**
 * Sorts pages under their parents.
 * @param pages - The pages.
 * @returns The pages under each id.
 */
export const childrenOf = (pages: readonly PageSummary[]): Map<string, PageSummary[]> => {
  const under = new Map<string, PageSummary[]>();
  for (const page of pages) under.set(page.parent, [...(under.get(page.parent) ?? []), page]);
  return under;
};

/**
 * Finds what is due to be deleted.
 * @param files - The files of the pages.
 * @param now - The time, in milliseconds since 1970.
 * @returns The pages that are due and the files to delete.
 */
export const duePages = (files: readonly FileRecord[], now: number = Date.now()): Due => {
  const pages = listPages(files);
  const rows = new Map(files.map((file) => [file.path, file]));
  /**
   * Tells whether a page can go.
   * @param page - The page.
   * @returns Whether it was left alone long enough and GitHub holds it as it is here.
   */
  const stale = (page: PageSummary): boolean => {
    const row = rows.get(page.path);
    const touched = Math.max(Date.parse(page.trashed) || 0, page.updated ?? 0);
    return !!row && !row.dirty && now - touched > KEEP && !needsChoice(row.content ?? "");
  };
  const under = childrenOf(pages);
  const roots = new Set<string>();
  const due = new Set<PageSummary>();
  for (const page of pages) {
    // A time that cannot be read is never long enough ago.
    if (Number.isNaN(Date.parse(page.trashed))) continue;
    const group = withSubpages(under, page);
    if (!group.every(stale)) continue;
    roots.add(page.id);
    for (const member of group) due.add(member);
  }
  return { roots, pages: [...due] };
};
