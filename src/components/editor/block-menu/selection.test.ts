/**
 * @file Tests which row the arrow keys, Home and End select in the block menu.
 */

import { describe, expect, it } from "vitest";

import { moveSelection } from "@/components/editor/block-menu/selection";

describe("moveSelection", () => {
  it("moves down and up, and wraps around at both ends", () => {
    expect(moveSelection("ArrowDown", 1, 5)).toBe(2);
    expect(moveSelection("ArrowUp", 1, 5)).toBe(0);
    expect(moveSelection("ArrowDown", 4, 5)).toBe(0);
    expect(moveSelection("ArrowUp", 0, 5)).toBe(4);
  });

  it("jumps to the first and the last row", () => {
    expect(moveSelection("Home", 3, 5)).toBe(0);
    expect(moveSelection("End", 1, 5)).toBe(4);
  });

  it("leaves other keys, and an empty menu, alone", () => {
    expect(moveSelection("a", 1, 5)).toBeNull();
    expect(moveSelection("ArrowDown", 0, 0)).toBeNull();
  });
});
