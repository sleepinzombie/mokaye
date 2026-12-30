/**
 * @file Puts pages into a tree from what each says about itself: its parent and its place among its siblings.
 * Every device builds the same tree from the same files, and no page is ever left out, whatever the files say.
 */

import type { PageSummary } from "./list-pages";

/** A page with the pages under it. */
export type PageNode = { page: PageSummary; children: PageNode[] };

/**
 * Compares two strings by their characters, which is the same on every device and in every language.
 * @param a - One.
 * @param b - The other.
 * @returns A negative number when `a` comes first.
 */
const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Orders siblings: those given a place by it, then the rest with the oldest first. Ties go by id.
 * @param a - One page.
 * @param b - The other.
 * @returns A negative number when `a` comes first.
 */
const bySibling = (a: PageSummary, b: PageSummary): number => {
  if (a.order !== b.order) {
    if (a.order === "" || b.order === "") return a.order === "" ? 1 : -1;
    return compare(a.order, b.order);
  }
  return (a.created ?? 0) - (b.created ?? 0) || compare(a.id, b.id);
};

/**
 * Says which page each page sits under. A parent that is not there counts as none, and where pages are each
 * other's parents, the one with the lowest id goes to the top.
 * @param pages - The pages.
 * @returns The parent of every page that has one.
 */
const parentsOf = (pages: readonly PageSummary[]): Map<string, string> => {
  const ids = new Set(pages.map((page) => page.id));
  const parents = new Map(
    pages.flatMap(({ id, parent }) => (parent !== id && ids.has(parent) ? [[id, parent]] : [])) as [
      string,
      string,
    ][],
  );
  const settled = new Set<string>();
  for (const { id } of pages) {
    const walked: string[] = [];
    let at: string | undefined = id;
    while (at !== undefined && !settled.has(at) && !walked.includes(at)) {
      walked.push(at);
      at = parents.get(at);
    }
    if (at !== undefined && walked.includes(at)) {
      const [lowest] = walked.slice(walked.indexOf(at)).sort(compare);
      parents.delete(lowest!);
    }
    for (const seen of walked) settled.add(seen);
  }
  return parents;
};

/**
 * Builds the tree.
 * @param pages - The pages, no two with one id.
 * @returns The pages at the top, each with the pages under it.
 */
export const pageTree = (pages: readonly PageSummary[]): PageNode[] => {
  const parents = parentsOf(pages);
  const under = new Map<string, PageSummary[]>();
  for (const page of pages) {
    const parent = parents.get(page.id) ?? "";
    const siblings = under.get(parent);
    if (siblings) siblings.push(page);
    else under.set(parent, [page]);
  }
  /**
   * Builds the branches under one page.
   * @param id - The page's id, or an empty string for the top.
   * @returns The branches.
   */
  const branches = (id: string): PageNode[] =>
    (under.get(id) ?? []).sort(bySibling).map((page) => ({ page, children: branches(page.id) }));
  return branches("");
};
