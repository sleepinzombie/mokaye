/**
 * @file Tests for how a list says when a page was edited, across midnight and the new year.
 */

import { expect, it } from "vitest";

import { editedLabel } from "./edited";

const NOW = new Date(2027, 0, 3, 0, 30);

it.each([
  [new Date(2027, 0, 3, 0, 5), "00:05"],
  [new Date(2027, 0, 2, 23, 59), "Yesterday"],
  [new Date(2026, 11, 28, 12), "Monday"],
  [new Date(2026, 11, 27, 12), "27 Dec 2026"],
  [new Date(2027, 0, 20, 12), "20 Jan"],
])("says when %s was", (date, expected) => {
  expect(editedLabel(date.getTime(), NOW, "en-GB")).toBe(expected);
});

it("says nothing when the page does not", () => {
  expect(editedLabel(null, NOW)).toBe("");
});
