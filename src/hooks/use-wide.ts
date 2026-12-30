/**
 * @file The hook that says whether the window is wide enough for the sidebar.
 */

"use client";

import { useSyncExternalStore } from "react";

/** The width from which the sidebar shows, which the `lg` classes use too. */
const WIDE = "(min-width: 64rem)";

/**
 * Follows the window's width.
 * @param listener - Called when the answer changes.
 * @returns Stops following.
 */
const onWidth = (listener: () => void): (() => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

/**
 * Asks whether the window has a sidebar.
 * @returns Whether it has.
 */
const isWide = (): boolean => window.matchMedia(WIDE).matches;

/**
 * Stands for the answer where there is no window.
 * @returns `false`.
 */
const assumeNarrow = (): boolean => false;

/**
 * Follows whether the window is wide.
 * @returns Whether it is.
 */
export const useWide = (): boolean => useSyncExternalStore(onWidth, isWide, assumeNarrow);
