/**
 * @file Keeps the app's height equal to the visible area of the screen, and records whether an
 * on-screen keyboard is open.
 *
 * Safari on iPhone keeps the layout viewport full height when the keyboard opens and scrolls the
 * visible area instead, which drags fixed bars out of place. The shell is sized to the visual
 * viewport instead, so everything above the keyboard stays where it was laid out. Chrome on
 * Android resizes the layout itself, and this hook then simply agrees with it.
 */

"use client";

import { useEffect } from "react";

/** How much shorter than the window the visible area must be before it counts as a keyboard. */
const KEYBOARD_MIN_HEIGHT = 120;

/**
 * Publishes the visible height as `--app-height`, what covers the bottom of the window as `--keyboard-inset`, for
 * what is not inside the shell, and the keyboard state as `data-keyboard`
 * (`open` or `closed`) on the root element, and undoes any scroll the browser applies to the page.
 * @example
 * // In the app shell: a bar that should hide with the keyboard uses the `in-data-[keyboard=open]:hidden` class.
 * useVisualViewport();
 */
export const useVisualViewport = (): void => {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;

    /**
     * Copies the current visual viewport size to the root element and resets page scroll.
     */
    const update = () => {
      root.style.setProperty("--app-height", `${viewport.height}px`);
      const covered = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      root.style.setProperty("--keyboard-inset", `${covered}px`);
      root.dataset.keyboard =
        window.innerHeight - viewport.height > KEYBOARD_MIN_HEIGHT ? "open" : "closed";
      if (window.scrollY !== 0 || viewport.offsetTop !== 0) window.scrollTo(0, 0);
    };

    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      root.style.removeProperty("--app-height");
      root.style.removeProperty("--keyboard-inset");
      delete root.dataset.keyboard;
    };
  }, []);
};
