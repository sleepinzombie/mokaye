/**
 * @file Checks the theme CSS for contrast, in every combination of theme, mode and accent. Text tokens
 * must reach 4.5:1 against each surface they are drawn on, and the outlines that show a control (a
 * checkbox ring, an input border, the focus ring) 3:1, as WCAG 2.2 level AA asks. The tokens are read
 * from the real CSS files and resolved the way the browser would: rules that match are applied in order
 * of specificity and then of position, and `var()` is followed, into Tailwind's own palette where the
 * accent scales use it.
 */

import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { ACCENTS, THEMES } from "@/lib/theme/appearance";
import { contrastRatio } from "@/lib/theme/contrast";

/**
 * Reads a file from the repository.
 * @param file - Its path from the repository root.
 * @returns Its text.
 */
const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf8");

type Rule = { selectors: string[]; tokens: Record<string, string>; order: number };

/**
 * Reads the rules of a stylesheet that has no nesting: each selector list with the custom properties
 * it sets.
 * @param css - The stylesheet.
 * @param firstOrder - The position of its first rule among all the stylesheets.
 * @returns The rules.
 */
const readRules = (css: string, firstOrder: number): Rule[] =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
    (match, index) => ({
      selectors: match[1]!.split(",").map((selector) => selector.trim()),
      tokens: Object.fromEntries(
        [...match[2]!.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((token) => [
          token[1]!,
          token[2]!.trim(),
        ]),
      ),
      order: firstOrder + index,
    }),
  );

const RULES = ["accents", "paper", "studio"].flatMap((name, index) =>
  readRules(read(`src/app/themes/${name}.css`), index * 100),
);

/** Tailwind's palette, which the accent scales point into. */
const PALETTE = Object.fromEntries(
  [...read("node_modules/tailwindcss/theme.css").matchAll(/(--color-[\w-]+)\s*:\s*([^;]+);/g)].map(
    (token) => [token[1]!, token[2]!.trim()],
  ),
);

type Combination = { theme: string; dark: boolean; accent: string };

/**
 * Says how specific a selector is, as CSS counts: its classes, attributes and pseudo-classes.
 * @param selector - One selector, such as `[data-theme="paper"].dark`.
 * @returns How many of them it has.
 */
const specificity = (selector: string): number => (selector.match(/\.|\[|:/g) ?? []).length;

/**
 * Says whether a selector applies to a combination.
 * @param selector - One selector, a run of simple selectors such as `:root.dark`.
 * @param combination - The theme, mode and accent.
 * @returns Whether every part of it matches.
 */
const matches = (selector: string, combination: Combination): boolean =>
  [...selector.matchAll(/:root|\.dark|\[data-theme="(\w+)"\]|\[data-accent="(\w+)"\]/g)].every(
    (part) =>
      part[0] === ":root"
        ? true
        : part[0] === ".dark"
          ? combination.dark
          : part[1]
            ? part[1] === combination.theme
            : part[2] === combination.accent,
  );

/**
 * Works out every token for a combination, as the browser would.
 * @param combination - The theme, mode and accent.
 * @returns The tokens, with values that may still point at other tokens.
 */
const tokensFor = (combination: Combination): Record<string, string> => {
  const applied = RULES.flatMap((rule) =>
    rule.selectors
      .filter((selector) => matches(selector, combination))
      .map((selector) => ({
        weight: specificity(selector),
        order: rule.order,
        tokens: rule.tokens,
      })),
  ).sort((a, b) => a.weight - b.weight || a.order - b.order);
  return Object.assign({}, ...applied.map((rule) => rule.tokens));
};

/**
 * Follows `var()` references until a colour is left.
 * @param name - The token.
 * @param tokens - The combination's tokens.
 * @returns The colour the token comes to.
 */
const colorOf = (name: string, tokens: Record<string, string>): string => {
  let value = tokens[name] ?? PALETTE[name];
  for (let hops = 0; value?.startsWith("var("); hops += 1) {
    const next = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
    if (!next || hops > 5) throw new Error(`${name} cannot be resolved from "${value}".`);
    value = tokens[next] ?? PALETTE[next];
  }
  if (!value) throw new Error(`${name} is not defined.`);
  return value;
};

/** Text on a surface: the ratio it must reach is 4.5. */
const TEXT: [string, string[]][] = [
  ["--foreground", ["--background", "--surface", "--muted", "--popover", "--accent"]],
  ["--muted-foreground", ["--background", "--surface", "--muted", "--popover", "--accent"]],
  ["--accent-foreground", ["--accent"]],
  ["--primary", ["--background", "--surface", "--popover", "--muted"]],
  ["--destructive", ["--background", "--surface", "--popover", "--muted"]],
  ["--success", ["--background", "--surface", "--muted"]],
  ["--warning", ["--background", "--surface", "--muted"]],
  ["--primary-foreground", ["--primary", "--primary-hover"]],
];

/** What shows a control: the ratio it must reach is 3. */
const OUTLINES: [string, string[]][] = [
  ["--control-border", ["--background", "--surface", "--muted"]],
  ["--ring", ["--background", "--surface"]],
];

const COMBINATIONS: Combination[] = THEMES.flatMap((theme) =>
  [false, true].flatMap((dark) => ACCENTS.map((accent) => ({ theme, dark, accent }))),
);

/**
 * Lists the pairs of a table that fall short of a ratio.
 * @param combination - The theme, mode and accent.
 * @param pairs - The foregrounds and the surfaces each is drawn on.
 * @param minimum - The ratio to reach.
 * @returns A sentence for each pair that does not reach it.
 */
const shortfalls = (
  combination: Combination,
  pairs: [string, string[]][],
  minimum: number,
): string[] => {
  const tokens = tokensFor(combination);
  return pairs.flatMap(([foreground, surfaces]) =>
    surfaces.flatMap((surface) => {
      const ratio = contrastRatio(colorOf(foreground, tokens), colorOf(surface, tokens));
      return ratio >= minimum
        ? []
        : [`${foreground} on ${surface} is ${ratio.toFixed(2)}:1, under ${minimum}:1`];
    }),
  );
};

describe("theme contrast", () => {
  it.each(COMBINATIONS)(
    "text reaches 4.5:1 in $theme, dark $dark, accent $accent",
    (combination) => {
      expect(shortfalls(combination, TEXT, 4.5)).toEqual([]);
    },
  );

  it.each(COMBINATIONS)(
    "control outlines reach 3:1 in $theme, dark $dark, accent $accent",
    (combination) => {
      expect(shortfalls(combination, OUTLINES, 3)).toEqual([]);
    },
  );

  it("reads the active navigation text on its tint in light mode, where the tint is a plain colour", () => {
    for (const theme of THEMES)
      for (const accent of ACCENTS)
        expect(
          shortfalls({ theme, dark: false, accent }, [["--primary", ["--primary-subtle"]]], 4.5),
        ).toEqual([]);
  });
});
