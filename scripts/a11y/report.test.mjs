/**
 * @file Tests for what the accessibility run concludes from axe's findings and the walk with the Tab key.
 */

import { describe, expect, it } from "vitest";

import { axeProblems, focusProblems } from "./report.mjs";

describe("axeProblems", () => {
  it("names the view, the rule, its impact and where it is broken", () => {
    const problems = axeProblems("settings (dark)", [
      {
        id: "color-contrast",
        impact: "serious",
        help: "Elements must meet minimum color contrast ratio thresholds",
        nodes: [{ target: ["p.note"] }, { target: ["a.more"] }],
      },
    ]);
    expect(problems).toEqual([
      "settings (dark): color-contrast (serious), Elements must meet minimum color contrast ratio thresholds, at p.note; a.more",
    ]);
  });

  it("lists the first three elements and counts the rest", () => {
    const nodes = ["a", "b", "c", "d", "e"].map((target) => ({ target: [target] }));
    const [problem] = axeProblems("x", [{ id: "rule", impact: "minor", help: "Help", nodes }]);
    expect(problem).toBe("x: rule (minor), Help, at a; b; c and 2 more");
  });
});

describe("focusProblems", () => {
  /** @type {import("./report.mjs").FocusStop} */
  const fine = { element: 'button "Save"', textEntry: false, ring: true, obscured: false };

  it("finds nothing wrong with a ring that is in view", () => {
    expect(focusProblems("v", [fine])).toEqual([]);
  });

  it("flags an element without a focus ring, but not a field where the caret shows focus", () => {
    expect(focusProblems("v", [{ ...fine, ring: false }])).toEqual([
      'v: button "Save" shows no focus ring.',
    ]);
    expect(
      focusProblems("v", [{ ...fine, element: 'div "Page text"', ring: false, textEntry: true }]),
    ).toEqual([]);
  });

  it("flags an element hidden behind something when focused", () => {
    expect(focusProblems("v", [{ ...fine, obscured: true }])).toEqual([
      'v: button "Save" is hidden behind something when focused.',
    ]);
  });
});
