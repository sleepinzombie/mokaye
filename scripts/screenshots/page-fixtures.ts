/**
 * @file Made-up pages for the pictures of the page list and of one page.
 */

import type { MoveTarget } from "@/features/pages/move-picker";
import type { TreeItem } from "@/lib/pages/tree-item";

/** The pages the list shows, with the odd ones: no icon, no title, a long title and no known date. */
const FLAT: readonly Omit<TreeItem, "children">[] = [
  { id: "a1b2c3d4e5", title: "Weekend in the hills", icon: "🏔️", edited: "14:05" },
  { id: "b1b2c3d4e5", title: "Reading list", icon: null, edited: "09:30" },
  { id: "c1b2c3d4e5", title: "", icon: null, edited: "Yesterday" },
  { id: "d1b2c3d4e5", title: "Recipes to try this winter", icon: "🍲", edited: "Tuesday" },
  {
    id: "e1b2c3d4e5",
    title: "Everything to sort out before the move, room by room, with who does what",
    icon: null,
    edited: "3 Dec",
  },
  { id: "f1b2c3d4e5", title: "Bike repairs", icon: "🚲", edited: "18 Nov 2025" },
  { id: "g1b2c3d4e5", title: "notes from an old folder", icon: null, edited: "" },
];

/** The pages as a list without subpages. */
export const PAGE_ROWS: readonly TreeItem[] = FLAT.map((row) => ({ ...row, children: [] }));

/** The title of the page the page views open. */
export const PAGE_TITLE = "Weekend in the hills";

/** The text of the page the page views open. */
export const PAGE_BODY = `
A short plan for the trip, with the things still to sort out.

## Before we leave

- [x] Book the cabin
- [ ] Buy food for two days
- [ ] Charge the camera

## Route

1. Drive to the lake car park
2. Walk the ridge path
3. Come back down before dark

> Start early. The path is easy, but the light goes by six.
`;

/** The same page as its whole file. */
export const PAGE_FILE = `---
id: a1b2c3d4e5
title: ${PAGE_TITLE}
icon: 🏔️
created: 2026-12-12T09:14:02+04:00
updated: 2026-12-26T14:05:45+04:00
---
${PAGE_BODY}`;

/** The pages with two that have changes to publish. */
export const UNPUBLISHED_ROWS: readonly TreeItem[] = PAGE_ROWS.map((row, index) => ({
  ...row,
  unpublished: index < 2,
}));

/** The same pages when two of them wait for a choice, one of those unpublished too. */
export const CONFLICTED_ROWS: readonly TreeItem[] = UNPUBLISHED_ROWS.map((row, index) => ({
  ...row,
  needsChoice: index === 1 || index === 4,
}));

/** The same pages as a tree: two branches, one of them two levels deep, and a long title under a page. */
export const TREE_ROWS: readonly TreeItem[] = (() => {
  const [trip, reading, untitled, recipes, move, bike, old] = CONFLICTED_ROWS;
  return [
    {
      ...trip!,
      children: [
        { ...recipes!, children: [] },
        { ...bike!, children: [] },
      ],
    },
    { ...reading!, children: [{ ...move!, children: [{ ...untitled!, children: [] }] }] },
    old!,
  ];
})();

/** Where a page can be moved: the tree without it, two levels deep, and where it is now. */
/** Two pages marked as favourites, one of them a subpage in the tree. */
export const FAVOURITE_ROWS: readonly TreeItem[] = [PAGE_ROWS[0]!, PAGE_ROWS[3]!];

export const MOVE_TARGETS: readonly MoveTarget[] = [
  { id: "a", title: "Weekend in the hills", icon: "🏔️", depth: 0, current: true },
  { id: "b", title: "Recipes to try this winter", icon: "🍲", depth: 1, current: false },
  { id: "c", title: "Reading list", icon: null, depth: 0, current: false },
  {
    id: "d",
    title: "Everything to sort out before the move, room by room, with who does what",
    icon: null,
    depth: 1,
    current: false,
  },
  { id: "e", title: "", icon: null, depth: 2, current: false },
];
