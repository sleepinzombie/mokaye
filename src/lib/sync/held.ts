/**
 * @file Lets a screen say which file is being typed in, so a sync does not replace text under the cursor. The
 * screen registers a question, and the sync asks it just before it would change a file.
 */

/** Answers with the path being typed in, or `null`. */
type Holder = () => string | null;

const holders = new Set<Holder>();

/**
 * Registers a screen that may be typed in.
 * @param holder - Gives the path while it is being typed in.
 * @returns Removes the screen again.
 * @example
 * const release = holdWhile(() => (typing() ? page.path : null));
 */
export const holdWhile = (holder: Holder): (() => void) => {
  holders.add(holder);
  return () => void holders.delete(holder);
};

/**
 * Tells whether a file is being typed in.
 * @param path - The file.
 * @returns Whether it is.
 */
export const isHeld = (path: string): boolean => [...holders].some((holder) => holder() === path);
