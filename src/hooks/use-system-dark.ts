/**
 * @file Tells whether the operating system prefers a dark appearance, and follows it while the app
 * is open.
 */

"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-color-scheme: dark)";

/**
 * Calls a listener when the system's preference changes.
 * @param listener - What to call.
 * @returns A function that stops listening.
 */
const subscribe = (listener: () => void): (() => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

/**
 * Reads the system's preference now.
 * @returns Whether it is dark.
 */
const read = (): boolean => window.matchMedia(QUERY).matches;

/**
 * Reads the system's preference on the server, where there is none to read.
 * @returns False.
 */
const readOnServer = (): boolean => false;

/**
 * Follows the system's light or dark preference.
 * @returns Whether the system prefers dark now.
 * @example
 * const systemIsDark = useSystemDark();
 */
export const useSystemDark = (): boolean => useSyncExternalStore(subscribe, read, readOnServer);
