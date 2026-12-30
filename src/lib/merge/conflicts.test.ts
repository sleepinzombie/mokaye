/**
 * @file Tests for telling whether a page is waiting for a choice.
 */

import { describe, expect, it } from "vitest";

import { needsChoice } from "./conflicts";

const START = '<!-- mokaye:conflict device="A" at="1" -->';
const BLOCK = `${START}\na\n<!-- mokaye:conflict-other device="B" at="2" -->\nb\n<!-- mokaye:conflict-end -->`;

describe("needsChoice", () => {
  it("finds a conflict anywhere in a page", () => {
    expect(needsChoice(`Intro.\n\n- x\n${BLOCK}\n`)).toBe(true);
  });

  it("finds none in plain text, or where the markers do not pair up", () => {
    expect(needsChoice("Plain.\n")).toBe(false);
    expect(needsChoice(`${START}\nleft open\n`)).toBe(false);
  });
});
