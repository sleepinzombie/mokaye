/**
 * @file Brings in changes from other devices while the app is open: at the start, on coming back to it or back
 * online, and every minute while it is on screen. It never commits. The code that does the work is loaded when
 * it first runs.
 */

"use client";

import { useEffect } from "react";

/** How often to look while the app is visible, in milliseconds. */
const EVERY = 60_000;

/**
 * Looks for changes once. A failure is left for the next look, because nothing on the device depends on it.
 * @returns Whether a file was left because it is being typed in.
 */
const look = async (): Promise<boolean> => {
  try {
    const [{ pullChanges }, { browserGitHubClient }, { getDatabase }] = await Promise.all([
      import("@/lib/sync/pull"),
      import("@/lib/github/browser-client"),
      import("@/lib/store/db"),
    ]);
    const left = await pullChanges(browserGitHubClient(), getDatabase());
    return (left?.held.size ?? 0) > 0;
  } catch {
    return false;
  }
};

/**
 * Keeps the copy on this device up to date.
 */
export const useSync = (): void => {
  useEffect(() => {
    let running = false;
    let held = false;

    /**
     * Looks, unless a look is under way. A hidden app looks only for a file it had to leave.
     */
    const run = async (): Promise<void> => {
      const hidden = document.visibilityState !== "visible";
      if (running || !navigator.onLine || (hidden && !held)) return;
      running = true;
      held = await look();
      running = false;
    };
    /**
     * Starts a look from an event.
     */
    const start = (): void => void run();
    /**
     * Looks again when a file was left and the cursor may have moved off it. Focus has not moved yet when the
     * event arrives.
     */
    const released = (): void => {
      if (held) setTimeout(start);
    };

    start();
    const timer = setInterval(start, EVERY);
    window.addEventListener("focus", start);
    window.addEventListener("online", start);
    document.addEventListener("visibilitychange", start);
    document.addEventListener("focusout", released);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", start);
      window.removeEventListener("online", start);
      document.removeEventListener("visibilitychange", start);
      document.removeEventListener("focusout", released);
    };
  }, []);
};
