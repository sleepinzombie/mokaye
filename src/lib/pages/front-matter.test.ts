/**
 * @file Tests for reading and changing front matter: changing one key leaves every other byte alone, whatever
 * the file looks like, and a file that cannot be changed safely is refused.
 */

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import { readFrontMatter, setFrontMatter, splitPage } from "./front-matter";

const HAND_WRITTEN = `---
# Written by hand
id:   k3f9x2a7qd
title: 'Old title'   # keep this
tags:
  - work   # and this
  - "q1"
rating: 1.0
note: |
  title: not this one

parent:
---

title: Old title
`;

describe("setFrontMatter", () => {
  it("changes only the title in a hand-written file, for any title", () => {
    fc.assert(
      fc.property(fc.string({ unit: "grapheme" }), (title) => {
        const next = setFrontMatter(HAND_WRITTEN, "title", title);
        const [before = "", after = ""] = HAND_WRITTEN.split("'Old title'");
        expect(next?.startsWith(before)).toBe(true);
        expect(next?.endsWith(after)).toBe(true);
        expect(readFrontMatter(next ?? "").values).toEqual({
          ...readFrontMatter(HAND_WRITTEN).values,
          title,
        });
      }),
    );
  });

  it.each([
    [
      "Windows line endings",
      "---\r\ntitle: a\r\nb: 2\r\n---\r\nx\r\n",
      "---\r\ntitle: New\r\nb: 2\r\n---\r\nx\r\n",
    ],
    ["quotes by choice", '---\ntitle: "a b"\n---\n', '---\ntitle: "New"\n---\n'],
    ["quotes that were needed", '---\ntitle: "a: b"\n---\n', "---\ntitle: New\n---\n"],
    ["an empty value", "---\ntitle:\nb: 1\n---\n", "---\ntitle: New\nb: 1\n---\n"],
    ["an empty value and a comment", "---\ntitle: # c\n---\n", "---\ntitle: New # c\n---\n"],
    [
      "a value on several lines",
      "---\ntitle: >-\n  a\n  b\nc: 1\n---\n",
      "---\ntitle: New\nc: 1\n---\n",
    ],
    ["a missing key", "---\nid: a\n# end\n---\nx", "---\nid: a\n# end\ntitle: New\n---\nx"],
    ["indented keys", "---\n  id: a\n---\n", "---\n  id: a\n  title: New\n---\n"],
    ["empty front matter", "---\n---\nx\n\n---\n", "---\ntitle: New\n---\nx\n\n---\n"],
    ["no front matter", "x\n", "---\ntitle: New\n---\n\nx\n"],
    ["a byte order mark", "\uFEFFx\n", "\uFEFF---\ntitle: New\n---\n\nx\n"],
    [
      "a paragraph between two rules",
      "---\nHello\n---\n",
      "---\ntitle: New\n---\n\n---\nHello\n---\n",
    ],
  ])("handles %s", (_name, text, expected) => {
    expect(setFrontMatter(text, "title", "New")).toBe(expected);
  });

  it("keeps an unusual space at the end of a value", () => {
    const next = setFrontMatter("---\ntitle: a\n---\n", "title", "New\u00a0");
    expect(readFrontMatter(next ?? "").values.title).toBe("New\u00a0");
  });

  it("returns the same file when the value is already there", () => {
    expect(setFrontMatter(HAND_WRITTEN, "title", "Old title")).toBe(HAND_WRITTEN);
  });

  it.each([
    ["is not valid YAML", "---\ntitle: [a\n---\n"],
    ["repeats a key", "---\ntitle: a\ntitle: b\n---\n"],
    ["uses the value elsewhere", "---\ntitle: &t a\nother: *t\n---\n"],
  ])("refuses front matter that %s", (_name, text) => {
    expect(setFrontMatter(text, "title", "New")).toBeNull();
  });
});

describe("splitPage", () => {
  it("always gives parts that join back into the file", () => {
    const piece = fc.constantFrom(
      "---",
      "---\n",
      "\r\n",
      "\n",
      "title: a",
      "\uFEFF",
      "- b",
      " ",
      "x",
    );
    fc.assert(
      fc.property(fc.array(piece), (pieces) => {
        const text = pieces.join("");
        const { front, body } = splitPage(text);
        expect(front + body).toBe(text);
      }),
    );
  });
});

describe("readFrontMatter", () => {
  it("keeps single values as they were typed", () => {
    const { texts } = readFrontMatter("---\ntitle: 2026\nrating: 1.0\nparent:\ntags: [a]\n---\n");
    expect(texts).toEqual({ title: "2026", rating: "1.0" });
  });

  it("reports broken front matter instead of throwing", () => {
    expect(readFrontMatter("---\na: *missing\n---\nx")).toEqual({
      readable: false,
      values: {},
      texts: {},
    });
  });
});
