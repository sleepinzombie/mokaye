/**
 * @file Tests that the mark's colours are Paper's, which the image renderer cannot read from the CSS.
 */

import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { MARK_COLORS } from "@/app/mark-image";

/**
 * Reads a file of the app.
 * @param file - Its path from the project root.
 * @returns Its text.
 */
const read = (file: string): string => readFileSync(path.join(process.cwd(), file), "utf8");

/**
 * Finds the value a token is given in the first rule that sets it after a selector.
 * @param css - The stylesheet.
 * @param selector - Text that starts the rule's selector.
 * @param token - The token's name.
 * @returns The value.
 */
const tokenIn = (css: string, selector: string, token: string): string | undefined => {
  const rule = css.slice(css.indexOf(selector));
  return new RegExp(`${token}\\s*:\\s*([^;]+);`).exec(rule)?.[1]?.trim();
};

describe("MARK_COLORS", () => {
  it("is Paper's terracotta tile and its text colour on that tile", () => {
    expect(
      tokenIn(read("src/app/themes/accents.css"), '[data-accent="terracotta"]', "--accent-600"),
    ).toBe(MARK_COLORS.tile);
    expect(
      tokenIn(read("src/app/themes/paper.css"), '[data-theme="paper"]', "--primary-foreground"),
    ).toBe(MARK_COLORS.glyph);
  });
});
