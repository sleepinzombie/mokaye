/**
 * @file Follows whether the browser has a connection.
 */

"use client";

import { useSyncExternalStore } from "react";

/**
 * Calls a function when the connection comes or goes.
 * @param listener - What to call.
 * @returns Stops the calls.
 */
const onConnection = (listener: () => void): (() => void) => {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};

/**
 * Asks the browser whether it has a connection.
 * @returns Whether it has.
 */
const isOnline = (): boolean => navigator.onLine;

/**
 * Stands for the answer where there is no browser to ask.
 * @returns `true`.
 */
const assumeOnline = (): boolean => true;

/**
 * Follows the connection.
 * @returns Whether there is one.
 */
export const useOnline = (): boolean => useSyncExternalStore(onConnection, isOnline, assumeOnline);
