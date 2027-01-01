/**
 * @file What this tab is doing about sync right now: whether it is publishing, and whether the owner has the
 * details open. It lives only as long as the tab.
 */

/** The state. */
export type Activity = { publishing: number; open: boolean };

let current: Activity = { publishing: 0, open: false };
const listeners = new Set<() => void>();

/**
 * Changes the state and tells whoever follows it.
 * @param next - What changed.
 */
const change = (next: Partial<Activity>): void => {
  current = { ...current, ...next };
  listeners.forEach((listener) => listener());
};

/**
 * Gives the state now.
 * @returns The state.
 */
export const activity = (): Activity => current;

/**
 * Follows the state.
 * @param listener - Called after every change.
 * @returns Stops following.
 */
export const onActivity = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/**
 * Opens or closes the details.
 * @param open - Whether they are open.
 */
export const setPanelOpen = (open: boolean): void => change({ open });

/**
 * Says a publish is under way while it runs.
 * @param work - The publish.
 * @returns What it returns.
 */
export const whilePublishing = async <Result>(work: () => Promise<Result>): Promise<Result> => {
  change({ publishing: current.publishing + 1 });
  try {
    return await work();
  } finally {
    change({ publishing: current.publishing - 1 });
  }
};
