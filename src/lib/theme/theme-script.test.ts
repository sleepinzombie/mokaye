/**
 * @file Tests that the inline script, which sets the appearance before the first paint, agrees with
 * `resolveAppearance` for every combination of saved values, including values the app does not know,
 * and that it sets the colour of the `theme-color` tags.
 */

import vm from "node:vm";

import { describe, expect, it } from "vitest";

import { resolveAppearance, THEME_COLORS } from "@/lib/theme/appearance";
import { ACCENT_KEY, MODE_KEY, THEME_KEY, WIDTH_KEY } from "@/lib/theme/appearance";
import { THEME_SCRIPT, toScriptJson } from "@/lib/theme/theme-script";

type Saved = {
  mode: string | null;
  theme: string | null;
  accent: string | null;
  width?: string | null;
};

/** Every value tried for each choice: unset, each known value and one the app does not know. */
const MODES = [null, "system", "light", "dark", "sepia"];
const THEMES = [null, "paper", "studio", "glass"];
const ACCENTS = [null, "terracotta", "indigo", "blue", "emerald", "graphite", "pink"];
const WIDTHS = [null, "comfortable", "wide", "full", "huge"];

/**
 * Makes a made-up `theme-color` tag that remembers the colour set on it.
 * @param colors - Where the tag writes the colour it is given.
 * @returns The tag.
 */
const makeMetaTag = (colors: string[]) => {
  /**
   * Remembers the colour set on the tag.
   * @param _name - The attribute's name, which is always `content`.
   * @param value - The colour.
   */
  const setAttribute = (_name: string, value: string): void => {
    colors.push(value);
  };
  return { setAttribute };
};

/**
 * Runs the script in a made-up page and reads what it set.
 * @param saved - What local storage holds.
 * @param systemIsDark - What `prefers-color-scheme: dark` answers.
 * @param storageWorks - Whether local storage can be read at all.
 * @returns The classes and attributes on the root element and the colour of each `theme-color` tag.
 */
const run = (saved: Saved, systemIsDark: boolean, storageWorks = true) => {
  const stored: Record<string, string | null> = {
    [MODE_KEY]: saved.mode,
    [THEME_KEY]: saved.theme,
    [ACCENT_KEY]: saved.accent,
    [WIDTH_KEY]: saved.width ?? null,
  };
  const attributes: Record<string, string> = {};
  const classes = new Set<string>();
  const colors: string[][] = [[], []];

  /**
   * Reads one stored value, or fails like storage that is blocked.
   * @param key - The key.
   * @returns The value, or null when there is none.
   */
  const getItem = (key: string): string | null => {
    if (!storageWorks) throw new Error("denied");
    return stored[key] ?? null;
  };
  /**
   * Answers a media query the way the made-up system would.
   * @returns Whether the query matches.
   */
  const matchMedia = () => ({ matches: systemIsDark });
  /**
   * Adds or removes a class on the root element.
   * @param name - The class.
   * @param on - Whether it should be there.
   */
  const toggle = (name: string, on: boolean): void => {
    if (on) classes.add(name);
    else classes.delete(name);
  };
  /**
   * Sets an attribute on the root element.
   * @param name - The attribute.
   * @param value - Its value.
   */
  const setAttribute = (name: string, value: string): void => {
    attributes[name] = value;
  };
  /**
   * Finds the made-up `theme-color` tags.
   * @returns The tags.
   */
  const querySelectorAll = () => colors.map(makeMetaTag);

  const context = {
    localStorage: { getItem },
    matchMedia,
    document: { documentElement: { classList: { toggle }, setAttribute }, querySelectorAll },
  };
  vm.runInNewContext(THEME_SCRIPT, context);
  return {
    dark: classes.has("dark"),
    theme: attributes["data-theme"],
    accent: attributes["data-accent"],
    width: attributes["data-width"],
    colors: colors.map((seen) => seen[0]),
  };
};

describe("THEME_SCRIPT", () => {
  it("sets what resolveAppearance says, for every combination of saved values", () => {
    let combinations = 0;
    for (const mode of MODES)
      for (const theme of THEMES)
        for (const accent of ACCENTS)
          for (const width of WIDTHS)
            for (const systemIsDark of [false, true]) {
              const expected = resolveAppearance({ mode, theme, accent, width }, systemIsDark);
              const seen = run({ mode, theme, accent, width }, systemIsDark);
              expect(
                seen,
                JSON.stringify({ mode, theme, accent, width, systemIsDark }),
              ).toMatchObject(expected);
              combinations += 1;
            }
    expect(combinations).toBe(MODES.length * THEMES.length * ACCENTS.length * WIDTHS.length * 2);
  });

  it("sets every theme-color tag to the theme's background in the mode shown", () => {
    const saved = { mode: "dark", theme: "studio", accent: null };
    expect(run(saved, false).colors).toEqual([THEME_COLORS.studio.dark, THEME_COLORS.studio.dark]);
    expect(run({ ...saved, mode: "light", theme: null }, true).colors).toEqual([
      THEME_COLORS.paper.light,
      THEME_COLORS.paper.light,
    ]);
  });

  it("still gives the defaults when storage cannot be read", () => {
    const seen = run({ mode: null, theme: null, accent: null }, true, false);
    expect(seen).toMatchObject(resolveAppearance({}, true));
  });
});

describe("toScriptJson", () => {
  const hostile = {
    a: "</script><script>alert(1)</script>",
    b: "x & y",
    c: "line\u2028break\u2029end",
  };

  it("leaves nothing in the text that could end the script or a string literal", () => {
    const text = toScriptJson(hostile);
    expect(text).not.toMatch(/[<>&\u2028\u2029]/);
    expect(text).toContain("\\u003C/script\\u003E");
  });

  it("reads back as the same value, both as JSON and as a JavaScript expression", () => {
    const text = toScriptJson(hostile);
    expect(JSON.parse(text)).toEqual(hostile);
    expect(vm.runInNewContext(`(${text})`)).toEqual(hostile);
  });

  it("leaves the script that is built from the app's own constants free of such characters", () => {
    expect(THEME_SCRIPT).not.toContain("</");
    expect(THEME_SCRIPT).not.toMatch(/[\u2028\u2029]/);
  });
});
