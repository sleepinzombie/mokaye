/**
 * @file The appearance the owner has chosen, kept in this browser's local storage, with a way to read
 * it, change it and hear about changes made here or in another tab. It reads and writes the same
 * three keys that the pre-paint script reads, so a choice made in Settings is what the next load shows.
 */

import {
  ACCENTS,
  ACCENT_KEY,
  DEFAULT_THEME,
  DEFAULT_WIDTH,
  MODES,
  MODE_KEY,
  THEMES,
  THEME_KEY,
  WIDTHS,
  WIDTH_KEY,
  type Accent,
  type Mode,
  type ThemeName,
  type Width,
} from "@/lib/theme/appearance";

/** What the owner has chosen. An accent of null means the theme's own accent. */
export type Choices = { mode: Mode; theme: ThemeName; accent: Accent | null; width: Width };

/** Which setting a choice is for. */
export type ChoiceKind = keyof Choices;

/** The event that tells this tab a choice changed, since the `storage` event only reaches other tabs. */
export const CHANGE_EVENT = "mokaye:appearance-change";

const KEYS: Record<ChoiceKind, string> = {
  mode: MODE_KEY,
  theme: THEME_KEY,
  accent: ACCENT_KEY,
  width: WIDTH_KEY,
};

/** The choices before anything is saved, written as a snapshot. */
export const DEFAULT_SNAPSHOT = `system|paper||${DEFAULT_WIDTH}`;

/**
 * Picks the value if it is one of the allowed ones.
 * @param values - The allowed values.
 * @param value - The stored text.
 * @returns The value, or null when it is missing or unknown.
 */
const known = <T extends string>(values: readonly T[], value: string | null): T | null =>
  values.find((candidate) => candidate === value) ?? null;

/**
 * Reads the choices through a lookup, ignoring anything that is not a known value.
 * @param get - Returns the stored text for a key, or null.
 * @returns The choices, with defaults for what is missing.
 * @example
 * choicesFrom((key) => (key === "mokaye:theme" ? "dark" : null)); // { mode: "dark", theme: "paper", accent: null }
 */
export const choicesFrom = (get: (key: string) => string | null): Choices => ({
  mode: known(MODES, get(MODE_KEY)) ?? "system",
  theme: known(THEMES, get(THEME_KEY)) ?? DEFAULT_THEME,
  accent: known(ACCENTS, get(ACCENT_KEY)),
  width: known(WIDTHS, get(WIDTH_KEY)) ?? DEFAULT_WIDTH,
});

/**
 * Writes choices as one short text, so a component can tell whether they changed by comparing texts.
 * @param choices - The choices.
 * @returns The snapshot.
 */
export const toSnapshot = (choices: Choices): string =>
  `${choices.mode}|${choices.theme}|${choices.accent ?? ""}|${choices.width}`;

/**
 * Reads choices back from a snapshot.
 * @param snapshot - Text made by `toSnapshot`.
 * @returns The choices.
 */
export const fromSnapshot = (snapshot: string): Choices => {
  const [mode = "", theme = "", accent = "", width = ""] = snapshot.split("|");
  const values: Record<string, string> = {
    [MODE_KEY]: mode,
    [THEME_KEY]: theme,
    [ACCENT_KEY]: accent,
    [WIDTH_KEY]: width,
  };
  return choicesFrom((key) => values[key] ?? null);
};

/**
 * Reads one stored value, treating unreadable storage as empty.
 * @param key - The storage key.
 * @returns The stored text or null.
 */
const readKey = (key: string): string | null => {
  try {
    return globalThis.localStorage.getItem(key);
  } catch {
    return null;
  }
};

/**
 * Reads the saved choices from this browser as a snapshot.
 * @returns The snapshot, which stays the same text until a choice changes.
 */
export const readSnapshot = (): string => toSnapshot(choicesFrom(readKey));

/**
 * Saves one choice and tells this tab. Other tabs hear about it through the `storage` event. When
 * storage cannot be written the choice is not kept, and the page keeps what it was showing.
 * @param kind - Which setting.
 * @param value - The new value.
 */
export const saveChoice = (kind: ChoiceKind, value: string): void => {
  try {
    globalThis.localStorage.setItem(KEYS[kind], value);
  } catch {
    return;
  }
  globalThis.dispatchEvent(new Event(CHANGE_EVENT));
};

/**
 * Calls a listener whenever the saved choices may have changed, here or in another tab, including
 * when storage is cleared.
 * @param listener - What to call.
 * @returns A function that stops listening.
 */
export const subscribeChoices = (listener: () => void): (() => void) => {
  /**
   * Passes on a storage event when it is about one of the three keys, or about everything.
   * @param event - The storage event.
   */
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || Object.values(KEYS).includes(event.key)) listener();
  };
  globalThis.addEventListener("storage", onStorage);
  globalThis.addEventListener(CHANGE_EVENT, listener);
  return () => {
    globalThis.removeEventListener("storage", onStorage);
    globalThis.removeEventListener(CHANGE_EVENT, listener);
  };
};
