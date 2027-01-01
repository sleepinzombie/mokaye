/**
 * @file Where a page sits in the tree, where it can go, and what has to change to move it among its siblings.
 */

import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";

import type { PageSummary } from "./list-pages";
import type { PageNode } from "./tree";

/** Where a page is. */
export type Place = {
  /** The pages beside it, itself included, in order. */
  siblings: PageSummary[];
  /** Its position among them. */
  at: number;
  /** The page it sits under, or an empty string at the top level. */
  parent: string;
};

/** A page another can be moved under, with how far down the tree it is. */
export type Target = { page: PageSummary; depth: number };

/**
 * Finds a page in the tree.
 * @param nodes - The tree.
 * @param id - The page.
 * @param parent - The page the branches sit under.
 * @returns Its place, or `null` when it is not in the tree.
 */
export const placeOf = (nodes: readonly PageNode[], id: string, parent = ""): Place | null => {
  const at = nodes.findIndex((node) => node.page.id === id);
  if (at >= 0) return { siblings: nodes.map((node) => node.page), at, parent };
  for (const node of nodes) {
    const found = placeOf(node.children, id, node.page.id);
    if (found) return found;
  }
  return null;
};

/**
 * Lists the pages a page can be moved under: all but itself and what is under it, which would make a loop.
 * @param nodes - The tree.
 * @param id - The page to move.
 * @param depth - How far down the branches are.
 * @returns The pages, in the order of the tree.
 */
export const targetsFor = (nodes: readonly PageNode[], id: string, depth = 0): Target[] =>
  nodes.flatMap(({ page, children }) =>
    page.id === id ? [] : [{ page, depth }, ...targetsFor(children, id, depth + 1)],
  );

/**
 * Gives keys to as few pages as will put them in a wanted order, when the keys they have allow it.
 * @param pages - The pages in the wanted order.
 * @param moved - The position of the page that was moved.
 * @returns The new keys, or `null` when the keys there are cannot be worked with.
 */
const fewestKeys = (pages: readonly PageSummary[], moved: number): Map<string, string> | null => {
  const next = pages[moved + 1]?.order || null;
  const keys = new Map<string, string>();
  let last: string | null = null;
  // Pages with a key come first, so every page up to the moved one needs one, in order.
  for (const [index, page] of pages.slice(0, moved + 1).entries()) {
    let key = page.order;
    if (index === moved || key === "" || (last !== null && key <= last)) {
      key = generateKeyBetween(last, next);
    }
    if (next !== null && key >= next) return null;
    if (key !== page.order) keys.set(page.id, key);
    last = key;
  }
  const rest = pages.slice(moved + 1).map((page) => page.order);
  return rest.some((key) => key !== "" && last !== null && key <= last) ? null : keys;
};

/**
 * Works out the order keys that move a page one place among its siblings.
 * @param place - Where it is.
 * @param by - `-1` to move it up, `1` to move it down.
 * @returns The key to set on each page that needs one, or none when it cannot move that way.
 */
export const reorder = (place: Place, by: -1 | 1): Map<string, string> => {
  const { siblings, at } = place;
  const to = at + by;
  if (to < 0 || to >= siblings.length) return new Map();
  const pages = siblings.toSpliced(at, 1).toSpliced(to, 0, siblings[at]!);
  try {
    const keys = fewestKeys(pages, to);
    if (keys) return keys;
  } catch {
    // A key written by hand may not be one the next can be worked out from.
  }
  const fresh = generateNKeysBetween(null, null, pages.length);
  return new Map(pages.map((page, index) => [page.id, fresh[index]!]));
};
