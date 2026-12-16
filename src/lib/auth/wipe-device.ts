/**
 * @file Removes everything Mokaye keeps in this browser: local and session storage, every
 * IndexedDB database, the Cache Storage and any service workers. It is what "Sign out and wipe
 * this device" does for the copy of the notes and settings on the device. Each step is attempted
 * even when another fails, because a partial wipe is better than none.
 */

/** The browser APIs the wipe uses, so a test can supply its own. */
export type WipeTargets = {
  localStorage?: Pick<Storage, "clear">;
  sessionStorage?: Pick<Storage, "clear">;
  indexedDB?: {
    databases?: () => Promise<{ name?: string }[]>;
    deleteDatabase: (name: string) => unknown;
  };
  caches?: { keys: () => Promise<string[]>; delete: (key: string) => Promise<boolean> };
  serviceWorker?: {
    getRegistrations: () => Promise<readonly { unregister: () => Promise<boolean> }[]>;
  };
};

/**
 * Runs one step of the wipe and swallows its failure.
 * @param step - The work to do.
 * @returns Whether it completed.
 */
const attempt = async (step: () => unknown): Promise<boolean> => {
  try {
    await step();
    return true;
  } catch {
    return false;
  }
};

/**
 * Wipes the data kept on this device.
 * @param targets - The browser APIs to wipe. Defaults to this window's own.
 * @returns Whether every step that could run completed.
 */
export const wipeDevice = async (targets: WipeTargets = browserTargets()): Promise<boolean> => {
  const results = await Promise.all([
    attempt(() => targets.localStorage?.clear()),
    attempt(() => targets.sessionStorage?.clear()),
    attempt(async () => {
      const databases = (await targets.indexedDB?.databases?.()) ?? [];
      databases.forEach(({ name }) => name && targets.indexedDB?.deleteDatabase(name));
    }),
    attempt(async () => {
      const keys = (await targets.caches?.keys()) ?? [];
      await Promise.all(keys.map((key) => targets.caches?.delete(key)));
    }),
    attempt(async () => {
      const registrations = (await targets.serviceWorker?.getRegistrations()) ?? [];
      await Promise.all(registrations.map((registration) => registration.unregister()));
    }),
  ]);
  return results.every(Boolean);
};

/**
 * Collects this window's storage APIs, leaving out any the browser does not have.
 * @returns The targets.
 */
const browserTargets = (): WipeTargets => ({
  localStorage: globalThis.localStorage,
  sessionStorage: globalThis.sessionStorage,
  indexedDB: globalThis.indexedDB,
  caches: globalThis.caches,
  serviceWorker: globalThis.navigator?.serviceWorker,
});
