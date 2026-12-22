/**
 * @file The appearance the owner has chosen, as state a screen can read and change. A change is saved
 * on this device and put on the page at once, in every open tab, and a choice of System follows the
 * operating system while the app is open.
 */

"use client";

import { useEffect, useSyncExternalStore } from "react";

import { useSystemDark } from "@/hooks/use-system-dark";
import {
  applyAppearance,
  resolveAppearance,
  type Accent,
  type Mode,
  type ThemeName,
  type Width,
} from "@/lib/theme/appearance";
import {
  DEFAULT_SNAPSHOT,
  fromSnapshot,
  readSnapshot,
  saveChoice,
  subscribeChoices,
} from "@/lib/theme/appearance-store";

/** What `useAppearance` gives a screen. */
export type AppearanceState = {
  /** The chosen mode. */
  mode: Mode;
  /** The chosen theme. */
  theme: ThemeName;
  /** The accent in use: the chosen one, or the theme's own until one is chosen. */
  accent: Accent;
  /** Whether the page is showing dark values now. */
  dark: boolean;
  /** How wide the content is. */
  width: Width;
  /** Saves a mode and applies it. */
  setMode: typeof setMode;
  /** Saves a theme and applies it. */
  setTheme: typeof setTheme;
  /** Saves an accent and applies it. */
  setAccent: typeof setAccent;
  /** Saves a content width and applies it. */
  setWidth: typeof setWidth;
};

/**
 * Saves a mode.
 * @param mode - System, light or dark.
 */
const setMode = (mode: Mode): void => saveChoice("mode", mode);

/**
 * Saves a theme.
 * @param theme - The theme's name.
 */
const setTheme = (theme: ThemeName): void => saveChoice("theme", theme);

/**
 * Saves an accent.
 * @param accent - The accent's name.
 */
const setAccent = (accent: Accent): void => saveChoice("accent", accent);

/**
 * Saves a content width.
 * @param width - Comfortable, wide or full.
 */
const setWidth = (width: Width): void => saveChoice("width", width);

/**
 * Stops transitions for the frames in which the theme changes, so colours switch together instead of
 * fading one element at a time.
 * @param root - The root element.
 */
const pauseTransitions = (root: HTMLElement): void => {
  root.setAttribute("data-theme-switching", "");
  requestAnimationFrame(() => {
    requestAnimationFrame(() => root.removeAttribute("data-theme-switching"));
  });
};

/**
 * Reads the saved choices and keeps the page in step with them.
 * @returns The appearance and the functions that change it.
 * @example
 * const { theme, setTheme } = useAppearance();
 */
export const useAppearance = (): AppearanceState => {
  const snapshot = useSyncExternalStore(subscribeChoices, readSnapshot, () => DEFAULT_SNAPSHOT);
  const choices = fromSnapshot(snapshot);
  const dark = useSystemDark();
  const { theme, accent, dark: isDark, width } = resolveAppearance(choices, dark);

  useEffect(() => {
    const root = document.documentElement;
    const changed =
      root.getAttribute("data-theme") !== theme ||
      root.getAttribute("data-accent") !== accent ||
      root.classList.contains("dark") !== isDark ||
      root.getAttribute("data-width") !== width;
    if (changed) pauseTransitions(root);
    applyAppearance(document, { theme, accent, dark: isDark, width });
  }, [theme, accent, isDark, width]);

  return {
    mode: choices.mode,
    theme,
    accent,
    dark: isDark,
    width,
    setMode,
    setTheme,
    setAccent,
    setWidth,
  };
};
