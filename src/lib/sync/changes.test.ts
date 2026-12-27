/**
 * @file Tests for how much one commit carries.
 */

import { expect, it } from "vitest";

import { firstBatch, MAX_BYTES, MAX_FILES, type Change } from "./changes";

/**
 * Makes changes of one size.
 * @param count - How many.
 * @param size - The characters in each.
 * @returns The changes.
 */
const changes = (count: number, size: number): Change[] =>
  Array.from({ length: count }, (_, index) => ({
    path: `${index}.md`,
    content: "x".repeat(size),
    blobId: "id",
  }));

it("stops at the most files", () => {
  expect(firstBatch(changes(MAX_FILES + 1, 1))).toHaveLength(MAX_FILES);
});

it("stops before the files are too large once encoded, but always takes one", () => {
  expect(firstBatch(changes(3, MAX_BYTES / 4))).toHaveLength(2);
  expect(firstBatch(changes(2, MAX_BYTES))).toHaveLength(1);
});
