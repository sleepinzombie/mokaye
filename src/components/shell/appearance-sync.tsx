/**
 * @file Keeps the page in step with the saved appearance on every screen. A change made in Settings, or
 * in another tab, then reaches a screen that has no appearance controls of its own, and System follows
 * the operating system wherever the owner happens to be.
 */

"use client";

import { useAppearance } from "@/hooks/use-appearance";

/**
 * Applies the saved appearance whenever it changes. It draws nothing.
 * @returns Nothing.
 */
export const AppearanceSync = () => {
  useAppearance();
  return null;
};
