/**
 * @file Tests for the arithmetic of the performance run: percentiles, combining runs, the byte budgets and
 * the table.
 */

import { describe, expect, it } from "vitest";

import { combineRuns, formatTable, overBudget, percentile } from "./report.mjs";

/**
 * Builds a page result.
 * @param {Partial<import("./report.mjs").PageResult>} [parts] - What differs from a small, quick page.
 * @returns {import("./report.mjs").PageResult} The result.
 */
const result = (parts = {}) => ({
  bytes: { js: 100 * 1024, css: 5 * 1024, font: 68 * 1024 },
  lcp: 1000,
  cls: 0,
  longTasks: 0,
  blocking: 0,
  typing: null,
  ...parts,
});

describe("percentile", () => {
  it("picks by the nearest rank", () => {
    expect(percentile([40, 10, 30, 20], 50)).toBe(20);
    expect(percentile([40, 10, 30, 20], 95)).toBe(40);
    expect(percentile([7], 95)).toBe(7);
  });

  it("is 0 for no values", () => {
    expect(percentile([], 50)).toBe(0);
  });
});

describe("combineRuns", () => {
  it("keeps the median of each number, so one slow run does not move it", () => {
    const combined = combineRuns([
      result({ lcp: 900 }),
      result({ lcp: 5000 }),
      result({ lcp: 1000 }),
    ]);
    expect(combined.lcp).toBe(1000);
    expect(combined.bytes.js).toBe(100 * 1024);
  });

  it("combines typing only for runs that typed", () => {
    expect(combineRuns([result()]).typing).toBeNull();
    const typed = combineRuns([
      result({ typing: { p50: 10, p95: 30, max: 90 } }),
      result({ typing: { p50: 12, p95: 20, max: 50 } }),
      result({ typing: { p50: 11, p95: 25, max: 60 } }),
    ]);
    expect(typed.typing).toEqual({ p50: 11, p95: 25, max: 60 });
  });
});

describe("overBudget", () => {
  it("names each size over its budget, in kilobytes", () => {
    const problems = overBudget(
      { editor: result({ bytes: { js: 400 * 1024, css: 5 * 1024, font: 0 } }) },
      { editor: { js: 360, css: 15 } },
    );
    expect(problems).toEqual(["editor: JavaScript is 400.0 KB, over its budget of 360 KB."]);
  });

  it("passes a size exactly at its budget, and skips what has no budget", () => {
    expect(overBudget({ editor: result() }, { editor: { js: 100 } })).toEqual([]);
    expect(overBudget({ other: result() }, { editor: { js: 1 } })).toEqual([]);
  });
});

describe("formatTable", () => {
  it("shows each value beside its change from the baseline and its budget", () => {
    const table = formatTable(
      { settings: result({ bytes: { js: 102 * 1024, css: 5 * 1024, font: 68 * 1024 } }) },
      { settings: result() },
      { settings: { js: 105 } },
    );
    expect(table).toContain("| settings | JavaScript | 102.0 KB (+2.0 KB) | 105 KB |");
    expect(table).toContain("| settings | CSS | 5.0 KB (same) | none |");
    expect(table).toContain("| settings | LCP | 1000 ms (same) | report only |");
  });

  it("leaves out the change when there is no baseline, and adds typing when there is some", () => {
    const table = formatTable(
      { editor: result({ typing: { p50: 18, p95: 26, max: 129 } }) },
      {},
      {},
    );
    expect(table).toContain("| editor | JavaScript | 100.0 KB | none |");
    expect(table).toContain(
      "| editor | Typing p50 / p95 / max | 18 ms / 26 ms / 129 ms | report only |",
    );
  });
});
