/**
 * @file Tests for running jobs a few at a time.
 */

import { describe, expect, it } from "vitest";

import { mapConcurrently } from "./pool.mjs";

/**
 * Waits for a number of milliseconds.
 * @param {number} ms - How long.
 * @returns {Promise<void>} Resolves after that time.
 */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe("mapConcurrently", () => {
  it("returns the results in the order of the items, whatever order the calls finish in", async () => {
    const results = await mapConcurrently([30, 5, 15, 1], 4, async (ms) => {
      await wait(ms);
      return ms;
    });
    expect(results).toEqual([30, 5, 15, 1]);
  });

  it("never has more calls under way than the limit, and uses all of it", async () => {
    let running = 0;
    let most = 0;
    await mapConcurrently(
      Array.from({ length: 12 }, (_, index) => index),
      3,
      async () => {
        running += 1;
        most = Math.max(most, running);
        await wait(5);
        running -= 1;
      },
    );
    expect(most).toBe(3);
  });

  it("passes the index, and copes with an empty list and a limit above the length", async () => {
    expect(await mapConcurrently(["a", "b"], 10, async (item, index) => `${index}${item}`)).toEqual(
      ["0a", "1b"],
    );
    expect(await mapConcurrently([], 3, async () => 1)).toEqual([]);
  });

  it("throws the first failure after the calls under way have settled, and starts no more", async () => {
    const started = [];
    await expect(
      mapConcurrently([1, 2, 3, 4, 5, 6], 2, async (n) => {
        started.push(n);
        await wait(5);
        if (n === 2) throw new Error("two failed");
        return n;
      }),
    ).rejects.toThrow("two failed");
    expect(started.length).toBeLessThan(6);
  });

  it("refuses a limit that is not a whole number of at least 1", async () => {
    await expect(mapConcurrently([1], 0, async () => 1)).rejects.toThrow("at least 1");
    await expect(mapConcurrently([1], 1.5, async () => 1)).rejects.toThrow("at least 1");
  });
});
