/**
 * @file Lets one tab sync at a time, so two tabs cannot send the same changes or move the copy under each other.
 */

/**
 * Runs work when no other tab is syncing. A browser without locks runs it at once; the expected head of each
 * commit still stops one publish from overwriting another.
 * @param work - What to do.
 * @returns What the work returns.
 */
export const withSyncLock = <Result>(work: () => Promise<Result>): Promise<Result> =>
  // The lock is typed as if a promise from the work stayed a promise inside the result, which it does not.
  navigator.locks ? (navigator.locks.request("mokaye:sync", work) as Promise<Result>) : work();
