/**
 * @file Tests for the contrast maths against ratios that are known.
 */

import { describe, expect, it } from "vitest";

import { contrastRatio, parseColor } from "@/lib/theme/contrast";

describe("contrastRatio", () => {
  it("is 21 for black on white and 1 for a colour on itself", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777", "#777777")).toBeCloseTo(1, 5);
  });

  it("matches a published ratio: #767676 on white is 4.54", () => {
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  it("reads Tailwind's oklch colours: white and black as oklch give 21", () => {
    expect(contrastRatio("oklch(100% 0 0)", "oklch(0% 0 0)")).toBeCloseTo(21, 1);
  });

  it("is the same whichever colour is first", () => {
    expect(contrastRatio("#28231c", "#faf7f0")).toBeCloseTo(
      contrastRatio("#faf7f0", "#28231c"),
      10,
    );
  });
});

describe("parseColor", () => {
  it("refuses a colour it cannot read, instead of guessing", () => {
    expect(() => parseColor("color-mix(in oklch, red 10%, transparent)")).toThrow("Cannot read");
  });
});
