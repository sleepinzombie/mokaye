/**
 * @file Tests that Crepe's blocks are arranged into the menu's sections in order, numbered from the top,
 * with the ones that do not match the filter left out.
 */

import { describe, expect, it } from "vitest";

import { arrangeBlocks } from "@/components/editor/block-menu/block-items";

/**
 * Makes a made-up group of blocks the way Crepe describes them.
 * @param keys - The blocks' keys.
 * @returns The groups.
 */
const groupsOf = (...keys: string[]) => [
  {
    key: "all",
    label: "All",
    range: [0, keys.length] as [number, number],
    items: keys.map((key, index) => ({ key, label: key.toUpperCase(), icon: "", index })),
  },
];

describe("arrangeBlocks", () => {
  it("puts each block in its section, in the menu's order, with Quote and Divider under Advanced", () => {
    const sections = arrangeBlocks(groupsOf("quote", "bullet-list", "h1", "divider", "code"));
    expect(sections.map((section) => section.label)).toEqual(["Text", "Lists", "Advanced"]);
    expect(sections.flatMap((section) => section.rows.map((row) => row.key))).toEqual([
      "h1",
      "bullet-list",
      "quote",
      "divider",
      "code",
    ]);
  });

  it("numbers the rows from the top across the sections, and leaves out a section with none", () => {
    const sections = arrangeBlocks(groupsOf("table", "h2"));
    expect(sections.map((section) => section.key)).toEqual(["text", "advanced"]);
    expect(sections.flatMap((section) => section.rows.map((row) => row.position))).toEqual([0, 1]);
  });

  it("shows a block it does not know under Advanced, with Crepe's own name for it", () => {
    const [section] = arrangeBlocks(groupsOf("footnote"));
    expect(section?.key).toBe("advanced");
    expect(section?.rows[0]?.label).toBe("FOOTNOTE");
  });
});
