/**
 * @file Tests which control the arrow keys, Home and End move to inside a toolbar.
 */

import { describe, expect, it } from "vitest";

import { nextIndex } from "@/components/ui/toolbar/roving";

describe("nextIndex", () => {
  it("moves to the next and the previous control", () => {
    expect(nextIndex("ArrowRight", 1, 5)).toBe(2);
    expect(nextIndex("ArrowLeft", 1, 5)).toBe(0);
  });

  it("wraps around at both ends", () => {
    expect(nextIndex("ArrowRight", 4, 5)).toBe(0);
    expect(nextIndex("ArrowLeft", 0, 5)).toBe(4);
  });

  it("jumps to the first and the last control", () => {
    expect(nextIndex("Home", 3, 5)).toBe(0);
    expect(nextIndex("End", 1, 5)).toBe(4);
  });

  it("ignores other keys and an empty toolbar", () => {
    expect(nextIndex("a", 1, 5)).toBeNull();
    expect(nextIndex("ArrowRight", 0, 0)).toBeNull();
  });
});
