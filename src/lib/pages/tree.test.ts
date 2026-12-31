/**
 * @file Tests for the page tree: the order of siblings, and that no parent or loop ever hides a page.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { PageSummary } from "./list-pages";
import { pageTree, type PageNode } from "./tree";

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

/**
 * Writes a tree as nested ids.
 * @param nodes - The tree.
 * @returns The ids, each page with children followed by them in brackets.
 */
const shape = (nodes: readonly PageNode[]): string =>
  nodes
    .map(({ page: { id }, children }) => (children.length ? `${id}(${shape(children)})` : id))
    .join(" ");

describe("pageTree", () => {
  it("nests pages under their parents", () => {
    const pages = [page("a"), page("b", { parent: "a" }), page("c", { parent: "b" }), page("d")];
    expect(shape(pageTree(pages))).toBe("a(b(c)) d");
  });

  it("orders siblings by their place, then the rest by age, then by id", () => {
    const pages = [
      page("new", { created: 3 }),
      page("old", { created: 1 }),
      page("second", { order: "a1" }),
      page("first", { order: "a0", created: 9 }),
      page("tie2", { order: "a2" }),
      page("tie1", { order: "a2" }),
    ];
    expect(shape(pageTree(pages))).toBe("first second tie1 tie2 old new");
  });

  it("puts a page whose parent is missing, or is itself, at the top", () => {
    expect(shape(pageTree([page("a", { parent: "gone" }), page("b", { parent: "b" })]))).toBe(
      "a b",
    );
  });

  it("breaks a loop at its lowest id, keeping what hangs from it", () => {
    const pages = [
      page("c", { parent: "a" }),
      page("b", { parent: "c" }),
      page("a", { parent: "b" }),
      page("d", { parent: "c" }),
    ];
    expect(shape(pageTree(pages))).toBe("a(c(b d))");
    expect(shape(pageTree([...pages].reverse()))).toBe("a(c(b d))");
  });

  it("shows every page exactly once, the same whatever order they are read in", () => {
    const ids = ["a", "b", "c", "d", "e", "f"];
    const pages = fc.tuple(
      ...ids.map((id) =>
        fc
          .record({
            parent: fc.constantFrom("", "gone", ...ids),
            order: fc.constantFrom("", "a0", "a1"),
            created: fc.constantFrom(null, 1, 2),
          })
          .map((more) => page(id, more)),
      ),
    );
    fc.assert(
      fc.property(pages, (all) => {
        const tree = pageTree(all);
        expect(shape(tree).match(/[a-f]/g)?.sort()).toEqual(ids);
        expect(shape(pageTree([...all].reverse()))).toBe(shape(tree));
      }),
    );
  });
});
