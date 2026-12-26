/**
 * @file Tests for making a new page: its path, its text, and that the text reads back as it was given.
 */

import { describe, expect, it } from "vitest";

import { createPage } from "./create-page";
import { readFrontMatter } from "./front-matter";

const NOW = new Date("2026-12-12T05:14:02Z");

describe("createPage", () => {
  it("names the file after the title and a random id", () => {
    const page = createPage("Café: the plan!");
    expect(page.id).toMatch(/^[0-9a-z]{10}$/);
    expect(page.path).toBe(`pages/cafe-the-plan--${page.id}.md`);
    expect(createPage("Café: the plan!").id).not.toBe(page.id);
  });

  it.each([
    ["", "untitled"],
    ["🚀", "untitled"],
    ["買い物リスト", "買い物リスト"],
    ["../../secret", "secret"],
    [`${"word ".repeat(20)}`, "word-word-word-word-word-word-word-word-word-word"],
  ])("gives %j a safe file name", (title, slug) => {
    expect(createPage(title, NOW, "k3f9x2a7qd").path).toBe(`pages/${slug}--k3f9x2a7qd.md`);
  });

  it.each(["Plan: part #2", "2026", "- [ ] 'odd' \"title\"", "true"])(
    "writes front matter that gives back the title %j",
    (title) => {
      const { content } = createPage(title, NOW, "1234567890");
      expect(readFrontMatter(content).values).toMatchObject({ id: "1234567890", title });
      expect(content.endsWith("\n---\n\n")).toBe(true);
    },
  );
});
