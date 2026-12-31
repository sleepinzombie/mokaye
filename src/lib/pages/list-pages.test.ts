/**
 * @file Tests for listing pages: files written or copied by hand still list, each with its own id.
 */

import { describe, expect, it } from "vitest";

import { listPages } from "./list-pages";

/**
 * Lists one page.
 * @param content - Its text.
 * @returns What the list shows of it.
 */
const listOne = (content: string) => listPages([{ path: "pages/my-plan.md", content }])[0];

describe("listPages", () => {
  it("lists only the pages that are on the device, by title when they have no date", () => {
    const files = [
      { path: "pages/b.md", content: "---\ntitle: Week 10\n---\n" },
      { path: "pages/a.md", content: "---\ntitle: week 9\n---\n" },
      { path: "pages/deleted.md", content: null },
      { path: "pages/notes.txt", content: "x" },
      { path: "journal/2026/2026-12-12.md", content: "x" },
    ];
    expect(listPages(files).map((page) => page.title)).toEqual(["week 9", "Week 10"]);
  });

  it("puts the page edited last first, across time zones, and the ones with no date last", () => {
    const files = [
      { path: "pages/a.md", content: "---\ntitle: No date\n---\n" },
      { path: "pages/b.md", content: "---\ntitle: Old\nupdated: 2026-12-12T09:00:00+04:00\n---\n" },
      { path: "pages/c.md", content: "---\ntitle: New\nupdated: 2026-12-12T06:00:00+00:00\n---\n" },
      { path: "pages/d.md", content: "---\ntitle: Odd\nupdated: last week\n---\n" },
    ];
    expect(listPages(files).map((page) => page.title)).toEqual(["New", "Old", "No date", "Odd"]);
  });

  it("reads the id, title and icon", () => {
    expect(listOne("---\nid: k3f9x2a7qd\ntitle: Plan\nicon: 🚀\n---\n")).toEqual({
      id: "k3f9x2a7qd",
      path: "pages/my-plan.md",
      title: "Plan",
      icon: "🚀",
      updated: null,
      parent: "",
      order: "",
      trashed: "",
      created: null,
    });
  });

  it.each([
    ["no front matter", "Some text\n", "my plan"],
    ["no front matter and a heading", "\n# The plan #\n\nText\n", "The plan"],
    ["broken front matter", "---\ntitle: [a\n---\nText\n", "my plan"],
    ["a title left empty", '---\ntitle: ""\n---\n# Heading\n', ""],
  ])("names a page with %s", (_name, content, title) => {
    const page = listOne(content);
    expect(page?.title).toBe(title);
    expect(page?.id).toMatch(/^[0-9a-z]{10}$/);
    expect(listOne(content)?.id).toBe(page?.id);
  });

  it("lets the original keep a copied id, whatever order the files come in", () => {
    const content = "---\nid: k3f9x2a7qd\ntitle: Plan\n---\n";
    const files = [
      { path: "pages/a copy.md", content },
      { path: "pages/plan--k3f9x2a7qd.md", content },
    ];
    const ids = [files, files.toReversed()].map((order) =>
      Object.fromEntries(listPages(order).map((page) => [page.path, page.id])),
    );
    expect(ids[0]).toEqual(ids[1]);
    expect(ids[0]?.["pages/plan--k3f9x2a7qd.md"]).toBe("k3f9x2a7qd");
    expect(ids[0]?.["pages/a copy.md"]).not.toBe("k3f9x2a7qd");
  });
});
