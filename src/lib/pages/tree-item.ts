/**
 * @file A page as the tree and the list draw it.
 */

/** One page of the tree, with the pages under it. */
export type TreeItem = {
  id: string;
  title: string;
  icon: string | null;
  /** When it was edited, in words, or an empty string when the page does not say. */
  edited: string;
  /** Whether it has changes GitHub does not have. */
  unpublished?: boolean;
  /** Whether two devices changed the same words and a choice is waiting. */
  needsChoice?: boolean;
  children: readonly TreeItem[];
};

/**
 * Says what a full row shows after the title: when the page was edited, and one state at most, because a phone
 * has room for no more. A waiting choice matters more than whether the page was sent.
 * @param item - The page.
 * @returns The time, the state and its colour.
 */
export const detailsOf = (item: TreeItem) => ({
  trailing: item.edited,
  badge: item.needsChoice ? "Needs a choice" : item.unpublished ? "Not published" : undefined,
  badgeTone: item.needsChoice ? ("warning" as const) : ("accent" as const),
});
