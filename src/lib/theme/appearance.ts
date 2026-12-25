/**
 * @file How the saved appearance choices become what is on screen: the colour mode (system, light or
 * dark), the theme (Paper or Studio) and the accent. The choices are kept per device in local storage.
 * `resolveAppearance` turns them into the attributes set on `<html>`, falling back to a default for a
 * choice that is missing or not one the app knows. The inline script in `theme-script.ts` does the same
 * before the first paint and is built from the constants here, and a test runs it against this function
 * for every combination, so the two cannot drift apart.
 */

/** The key the colour mode (`system`, `light` or `dark`) is stored under. */
export const MODE_KEY = "mokaye:theme";

/** The key the theme (`paper` or `studio`) is stored under. */
export const THEME_KEY = "mokaye:theme-name";

/** The key the accent colour is stored under. */
export const ACCENT_KEY = "mokaye:accent";

/** The local storage key that holds the content width. */
export const WIDTH_KEY = "mokaye:width";

/** The colour modes. `system` follows the operating system. */
export const MODES = ["system", "light", "dark"] as const;

/** The themes: sets of neutrals, fonts, radii and texture. */
export const THEMES = ["paper", "studio"] as const;

/** How wide the content is: the readable column, a wider one, or the whole panel. */
export const WIDTHS = ["comfortable", "wide", "full"] as const;

/** The accent colours, each a scale named in `src/app/themes/accents.css`. */
export const ACCENTS = ["terracotta", "indigo", "blue", "emerald", "graphite"] as const;

export type Mode = (typeof MODES)[number];
export type ThemeName = (typeof THEMES)[number];
export type Accent = (typeof ACCENTS)[number];
export type Width = (typeof WIDTHS)[number];

/** The content width until one is chosen. */
export const DEFAULT_WIDTH: Width = "comfortable";

/** The theme a device uses until its owner picks another. */
export const DEFAULT_THEME: ThemeName = "paper";

/** The accent each theme uses until its owner picks one. */
export const DEFAULT_ACCENT: Record<ThemeName, Accent> = {
  paper: "terracotta",
  studio: "indigo",
};

/**
 * The colour of a screen's background in each theme and mode, which the phone's status bar and the
 * browser's title bar take through the `theme-color` tags. They match `--background` in the theme CSS.
 */
export const THEME_COLORS: Record<ThemeName, { light: string; dark: string }> = {
  paper: { light: "#faf7f0", dark: "#1b1814" },
  studio: { light: "#ffffff", dark: "#111113" },
};

/** What is stored, as it was read: any value can be there, or none. */
export type SavedAppearance = {
  mode?: string | null;
  theme?: string | null;
  accent?: string | null;
  width?: string | null;
};

/** What is set on `<html>`: the theme, whether it is the dark version, and the accent. */
export type Appearance = { theme: ThemeName; dark: boolean; accent: Accent; width: Width };

/**
 * Tells whether a stored value is one of the values the app knows.
 * @param values - The known values.
 * @param value - The stored value.
 * @returns Whether the value is one of them.
 */
const isOneOf = <T extends string>(
  values: readonly T[],
  value: string | null | undefined,
): value is T =>
  value !== null && value !== undefined && (values as readonly string[]).includes(value);

/**
 * Works out what to show from what is saved.
 * @param saved - The stored choices; a missing or unknown one falls back to its default.
 * @param systemIsDark - Whether the operating system prefers a dark appearance.
 * @returns The theme, whether it is dark, the accent (the theme's own until one is chosen) and the width.
 * @example
 * resolveAppearance({ mode: "system", theme: "studio" }, true);
 * // { theme: "studio", dark: true, accent: "indigo", width: "comfortable" }
 */
export const resolveAppearance = (saved: SavedAppearance, systemIsDark: boolean): Appearance => {
  const mode = isOneOf(MODES, saved.mode) ? saved.mode : "system";
  const theme = isOneOf(THEMES, saved.theme) ? saved.theme : DEFAULT_THEME;
  const accent = isOneOf(ACCENTS, saved.accent) ? saved.accent : DEFAULT_ACCENT[theme];
  const width = isOneOf(WIDTHS, saved.width) ? saved.width : DEFAULT_WIDTH;
  return { theme, dark: mode === "dark" || (mode === "system" && systemIsDark), accent, width };
};

/**
 * Puts an appearance on the page: the `dark` class and the theme and accent attributes on the root
 * element, and the colour of the `theme-color` tags, which is what the browser's title bar and an
 * installed app's status bar take. The pre-paint script does the same before the first paint.
 * @param doc - The document to change.
 * @param appearance - What to show.
 * @example
 * applyAppearance(document, resolveAppearance({ theme: "studio" }, false));
 */
export const applyAppearance = (
  doc: Pick<Document, "documentElement" | "querySelectorAll">,
  appearance: Appearance,
): void => {
  const root = doc.documentElement;
  root.classList.toggle("dark", appearance.dark);
  root.setAttribute("data-theme", appearance.theme);
  root.setAttribute("data-accent", appearance.accent);
  root.setAttribute("data-width", appearance.width);
  const color = THEME_COLORS[appearance.theme][appearance.dark ? "dark" : "light"];
  for (const meta of doc.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", color);
  }
};
