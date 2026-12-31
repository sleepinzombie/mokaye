/**
 * @file Tests for placing pages: where one can go, and that moving it up or down gives the order asked for,
 * whatever keys the pages had.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { PageSummary } from "./list-pages";
import { placeOf, reorder, targetsFor } from "./place";
import { pageTree } from "./tree";

/**
 * Makes a page.
 * @param id - Its id.
 * @param more - What else it says.
 * @returns The page.
 */
const page = (id: string, more: Partial<PageSummary> = {}): PageSummary => ({
  ...{ id, path: `pages/${id}.md`, title: id, icon: null, updated: null },
  ...{ parent: "", order: "", trashed: "", created: null },
  ...more,
});

const TREE = pageTree([
  page("a"),
  page("b", { parent: "a" }),
  page("c", { parent: "b" }),
  page("d"),
]);

describe("placeOf and targetsFor", () => {
  it("finds a page's siblings and parent", () => {
    expect(placeOf(TREE, "b")).toMatchObject({ at: 0, parent: "a" });
    expect(placeOf(TREE, "d")).toMatchObject({ at: 1, parent: "" });
    expect(placeOf(TREE, "gone")).toBeNull();
  });

  it("never offers a page itself or what is under it", () => {
    expect(targetsFor(TREE, "b").map((target) => target.page.id)).toEqual(["a", "d"]);
    expect(targetsFor(TREE, "d").map((target) => target.depth)).toEqual([0, 1, 2]);
  });
});

describe("reorder", () => {
  /**
   * Applies new keys and reads the order back from the tree.
   * @param pages - The pages.
   * @param keys - The keys to set.
   * @returns The ids at the top level, in order.
   */
  const orderOf = (pages: PageSummary[], keys: Map<string, string>): string[] =>
    pageTree(pages.map((p) => ({ ...p, order: keys.get(p.id) ?? p.order }))).map(
      (node) => node.page.id,
    );

  it("changes only the page moved, among pages that have keys", () => {
    const pages = [
      page("a", { order: "a0" }),
      page("b", { order: "a1" }),
      page("c", { order: "a2" }),
    ];
    const keys = reorder(placeOf(pageTree(pages), "c")!, -1);
    expect([...keys.keys()]).toEqual(["c"]);
    expect(orderOf(pages, keys)).toEqual(["a", "c", "b"]);
  });

  it("does nothing past either end", () => {
    const place = placeOf(pageTree([page("a"), page("b")]), "a")!;
    expect(reorder(place, -1).size).toBe(0);
  });

  it("gives the order asked for, whatever keys the pages had", () => {
    const ids = ["a", "b", "c", "d", "e"];
    const siblings = fc.tuple(
      ...ids.map((id) =>
        fc
          .record({
            order: fc.constantFrom("", "", "a0", "a1", "a2", "a0V", "zz", "not a key"),
            created: fc.constantFrom(null, 1, 2),
          })
          .map((more) => page(id, more)),
      ),
    );
    fc.assert(
      fc.property(siblings, fc.nat(4), fc.constantFrom(-1 as const, 1 as const), (pages, n, by) => {
        const tree = pageTree(pages);
        const id = tree[n]!.page.id;
        const before = tree.map((node) => node.page.id);
        const to = n + by;
        const wanted = to < 0 || to > 4 ? before : before.toSpliced(n, 1).toSpliced(to, 0, id);
        expect(orderOf(pages, reorder(placeOf(tree, id)!, by))).toEqual(wanted);
      }),
      { numRuns: 2000 },
    );
  });
});
