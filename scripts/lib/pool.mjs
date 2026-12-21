/**
 * @file Runs asynchronous jobs a few at a time. The scripts that check many pages in a browser use it
 * to keep several tabs busy at once instead of waiting for each page in turn.
 */

/**
 * Maps a list through an asynchronous function with at most `limit` calls under way at once, and
 * returns the results in the order of the list, whatever order the calls finish in. If a call fails,
 * no new call is started and the first failure is thrown once the calls already under way have settled.
 * @template T, R
 * @param {T[]} items - The items to map.
 * @param {number} limit - How many calls may be under way at once, at least 1.
 * @param {(item: T, index: number) => Promise<R>} work - The function to call for each item.
 * @returns {Promise<R[]>} The results, in the order of `items`.
 * @example
 * await mapConcurrently([1, 2, 3], 2, async (n) => n * 2); // [2, 4, 6]
 */
export const mapConcurrently = async (items, limit, work) => {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("The limit must be a whole number of at least 1.");
  }
  const results = new Array(items.length);
  let next = 0;
  let failure;
  /**
   * Takes the next item and works on it until there are none left or a call has failed.
   * @returns {Promise<void>} Resolves when this lane has nothing more to do.
   */
  const lane = async () => {
    while (next < items.length && failure === undefined) {
      const index = next;
      next += 1;
      try {
        results[index] = await work(items[index], index);
      } catch (error) {
        failure ??= { error };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  if (failure) throw failure.error;
  return results;
};
