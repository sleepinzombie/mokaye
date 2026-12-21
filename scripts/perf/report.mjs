/**
 * @file The arithmetic of the performance run, kept apart from the browser so it can be tested: the
 * median of several runs, percentiles of typing latency, the check against the byte budgets, and the
 * table the run prints and puts in a pull request.
 */

/** The kinds of file whose size is measured, in the order the table shows them. */
export const KINDS = ["js", "css", "font"];

/** How each kind is named in the table. */
const KIND_LABELS = { js: "JavaScript", css: "CSS", font: "Fonts" };

/**
 * What one page came to, as the median of its runs. Sizes are in bytes, times in milliseconds.
 * @typedef {object} PageResult
 * @property {Record<string, number>} bytes - Bytes by kind: `js` and `css` gzipped, `font` as served.
 * @property {number} lcp - When the largest content was painted.
 * @property {number} cls - The cumulative layout shift.
 * @property {number} longTasks - How many tasks took longer than 50 ms.
 * @property {number} blocking - The time tasks spent past their first 50 ms, added up.
 * @property {{ p50: number, p95: number, max: number } | null} typing - From a key press to the next
 * frame, for a page that is typed into; `null` for one that is not.
 */

/**
 * Picks a percentile from a list of numbers, by the nearest rank.
 * @param {number[]} values - The numbers, in any order.
 * @param {number} percent - The percentile, from 0 to 100.
 * @returns {number} The value at that rank, or 0 for an empty list.
 * @example
 * percentile([10, 20, 30, 40], 50); // 20
 */
export const percentile = (values, percent) => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil((percent / 100) * sorted.length));
  return sorted[rank - 1];
};

/**
 * The middle value of a list, the lower of the two middle ones for an even count.
 * @param {number[]} values - The numbers.
 * @returns {number} The median.
 */
export const median = (values) => percentile(values, 50);

/**
 * Rounds a number to a few decimals, so recorded times do not carry the timer's noise.
 * @param {number} value - The number.
 * @param {number} places - How many decimals to keep.
 * @returns {number} The rounded number.
 */
const round = (value, places) => Number(value.toFixed(places));

/**
 * Combines the runs of one page into one result, taking the median of every number, with times kept
 * to a tenth of a millisecond and the layout shift to four decimals. Sizes are the same
 * from run to run, so their median is simply that size.
 * @param {PageResult[]} runs - The runs, at least one.
 * @returns {PageResult} The combined result.
 */
export const combineRuns = (runs) => {
  /**
   * Takes the median of one number across the runs.
   * @param {(run: PageResult) => number} read - Reads the number from a run.
   * @returns {number} The median.
   */
  const pick = (read) => median(runs.map(read));
  const typed = runs.filter((run) => run.typing);
  return {
    bytes: Object.fromEntries(KINDS.map((kind) => [kind, pick((run) => run.bytes[kind] ?? 0)])),
    lcp: round(
      pick((run) => run.lcp),
      1,
    ),
    cls: round(
      pick((run) => run.cls),
      4,
    ),
    longTasks: pick((run) => run.longTasks),
    blocking: round(
      pick((run) => run.blocking),
      1,
    ),
    typing:
      typed.length === 0
        ? null
        : {
            p50: round(median(typed.map((run) => run.typing.p50)), 1),
            p95: round(median(typed.map((run) => run.typing.p95)), 1),
            max: round(median(typed.map((run) => run.typing.max)), 1),
          },
  };
};

/**
 * Writes a size in kilobytes with one decimal.
 * @param {number} bytes - The size.
 * @returns {string} For example `260.4 KB`.
 */
const kilobytes = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

/**
 * Writes a time in whole milliseconds.
 * @param {number} value - The time.
 * @returns {string} For example `48 ms`.
 */
const milliseconds = (value) => `${Math.round(value)} ms`;

/**
 * Writes a layout shift score with three decimals.
 * @param {number} value - The score.
 * @returns {string} For example `0.004`.
 */
const layoutShift = (value) => value.toFixed(3);

/**
 * Lists every size that is over its budget. Budgets are in kilobytes (1,024 bytes), per page and kind;
 * a page or kind without a budget is not checked. Times are never checked here, because they vary too
 * much between runs to fail a build on.
 * @param {Record<string, PageResult>} results - The results by page.
 * @param {Record<string, Record<string, number>>} budgets - The budgets by page and kind.
 * @returns {string[]} One sentence per size over budget, empty when all fit.
 * @example
 * overBudget({ editor: { bytes: { js: 400_000 } } }, { editor: { js: 360 } });
 * // ["editor: JavaScript is 390.6 KB, over its budget of 360 KB."]
 */
export const overBudget = (results, budgets) =>
  Object.entries(results).flatMap(([page, result]) =>
    KINDS.filter((kind) => budgets[page]?.[kind] !== undefined)
      .filter((kind) => (result.bytes[kind] ?? 0) > budgets[page][kind] * 1024)
      .map(
        (kind) =>
          `${page}: ${KIND_LABELS[kind]} is ${kilobytes(result.bytes[kind])}, over its budget of ${budgets[page][kind]} KB.`,
      ),
  );

/**
 * Writes the change from the baseline, or nothing when there is no baseline for it.
 * @param {number} now - The value now.
 * @param {number | undefined} before - The baseline value.
 * @param {(value: number) => string} write - How to write a value.
 * @returns {string} For example ` (+1.2 KB)`, or an empty string.
 */
const change = (now, before, write) => {
  if (before === undefined) return "";
  const delta = now - before;
  if (Math.abs(delta) < 1e-9) return " (same)";
  return ` (${delta > 0 ? "+" : "-"}${write(Math.abs(delta))})`;
};

/**
 * Builds the rows of the table for one page.
 * @param {string} page - The page's name.
 * @param {PageResult} result - What it came to.
 * @param {PageResult | undefined} before - Its baseline, if there is one.
 * @param {Record<string, number> | undefined} budget - Its budgets in kilobytes, if any.
 * @returns {string[]} The table rows.
 */
const pageRows = (page, result, before, budget) => {
  const rows = KINDS.map((kind) => {
    const now = result.bytes[kind] ?? 0;
    const limit = budget?.[kind] === undefined ? "none" : `${budget[kind]} KB`;
    return `| ${page} | ${KIND_LABELS[kind]} | ${kilobytes(now)}${change(now, before?.bytes[kind], kilobytes)} | ${limit} |`;
  });
  rows.push(
    `| ${page} | LCP | ${milliseconds(result.lcp)}${change(result.lcp, before?.lcp, milliseconds)} | report only |`,
    `| ${page} | Layout shift | ${layoutShift(result.cls)}${change(result.cls, before?.cls, layoutShift)} | report only |`,
    `| ${page} | Blocking time | ${milliseconds(result.blocking)}${change(result.blocking, before?.blocking, milliseconds)}, ${result.longTasks} long tasks | report only |`,
  );
  if (result.typing) {
    const { p50, p95, max } = result.typing;
    rows.push(
      `| ${page} | Typing p50 / p95 / max | ${milliseconds(p50)} / ${milliseconds(p95)} / ${milliseconds(max)}${change(p95, before?.typing?.p95, milliseconds)} | report only |`,
    );
  }
  return rows;
};

/**
 * Writes the results as a Markdown table, with the change from the baseline beside each value. For
 * typing, the change is that of the 95th percentile.
 * @param {Record<string, PageResult>} results - The results by page.
 * @param {Record<string, PageResult>} baseline - The baseline by page; may be empty.
 * @param {Record<string, Record<string, number>>} budgets - The budgets by page and kind.
 * @returns {string} The table.
 */
export const formatTable = (results, baseline, budgets) =>
  [
    "| Page | Measure | Now (change from baseline) | Budget |",
    "| --- | --- | --- | --- |",
    ...Object.entries(results).flatMap(([page, result]) =>
      pageRows(page, result, baseline[page], budgets[page]),
    ),
  ].join("\n");
