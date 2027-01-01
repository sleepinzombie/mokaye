/**
 * @file Which branches of the tree this device keeps folded. It is remembered in the browser, not in the
 * repository, because it is about this screen and not about the pages.
 */

const KEY = "mokaye:folded";
const listeners = new Set<() => void>();
let last: { raw: string | null; ids: ReadonlySet<string> } = { raw: null, ids: new Set() };

/**
 * Reads the folded ids. The same set is given until what is stored changes, so a screen can follow it.
 * @returns The ids.
 */
export const foldedPages = (): ReadonlySet<string> => {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
    if (raw !== last.raw) {
      const ids: unknown = JSON.parse(raw ?? "[]");
      last = { raw, ids: new Set(Array.isArray(ids) ? ids.map(String) : []) };
    }
  } catch {
    // Storage can be blocked or hold something else; then nothing is remembered as folded.
  }
  return last.ids;
};

/**
 * Folds a page's subpages away, or brings them back.
 * @param id - The page.
 */
export const toggleFolded = (id: string): void => {
  const ids = new Set(foldedPages());
  if (!ids.delete(id)) ids.add(id);
  try {
    window.localStorage.setItem(KEY, JSON.stringify([...ids]));
  } catch {
    last = { raw: last.raw, ids };
  }
  listeners.forEach((listener) => listener());
};

/**
 * Follows the folded ids.
 * @param listener - Called after every change.
 * @returns Stops following.
 */
export const onFolded = (listener: () => void): (() => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};
