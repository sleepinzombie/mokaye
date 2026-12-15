/**
 * @file Wires the token store to the real browser: the Web Locks API to run refreshes one at a time
 * across tabs, and a broadcast channel to share a fresh token between them. Where the browser has
 * no Web Locks, refreshes still run one at a time within the tab. The token lives in memory only.
 */

import { createTokenStore, type TokenEnvironment } from "./token-store";

const LOCK_NAME = "mokaye-token-refresh";
const CHANNEL_NAME = "mokaye-access-token";

/**
 * Builds the environment from the browser's own APIs.
 * @returns The pieces the token store needs.
 */
const browserEnvironment = (): TokenEnvironment => {
  let queue: Promise<unknown> = Promise.resolve();

  /**
   * Runs work alone: under a Web Lock across tabs, or after earlier work in this tab.
   * @param work - The work to run.
   * @returns What the work returns.
   */
  const withLock = <T>(work: () => Promise<T>): Promise<T> => {
    if ("locks" in navigator) {
      return navigator.locks.request(LOCK_NAME, work) as Promise<T>;
    }
    const next = queue.then(work, work) as Promise<T>;
    queue = next.catch(() => undefined);
    return next;
  };

  // The channel's handler type takes a full MessageEvent; the store only reads `data`.
  const channel =
    "BroadcastChannel" in globalThis
      ? (new BroadcastChannel(CHANNEL_NAME) as unknown as TokenEnvironment["channel"])
      : null;

  return { fetch: globalThis.fetch.bind(globalThis), now: Date.now, withLock, channel };
};

let store: ReturnType<typeof createTokenStore> | undefined;

/**
 * Returns this tab's token store, creating it on first use. Browser only.
 * @returns The store.
 */
export const browserTokenStore = (): ReturnType<typeof createTokenStore> => {
  store ??= createTokenStore(browserEnvironment());
  return store;
};
