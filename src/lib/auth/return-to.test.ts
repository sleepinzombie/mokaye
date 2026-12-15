/**
 * @file Tests for the return path: local paths pass through and everything else falls back to the
 * home page.
 */

import { describe, expect, it } from "vitest";

import { safeReturnTo } from "./return-to";

describe("safeReturnTo", () => {
  it("keeps a local path with its query and fragment", () => {
    expect(safeReturnTo("/pages/a?x=1#top")).toBe("/pages/a?x=1#top");
  });

  it.each([
    null,
    "",
    "pages",
    "//example.com",
    "https://example.com",
    "/\\example.com",
    "/a b",
    "/a\nb",
    "/auth/login",
    "/auth",
    `/${"a".repeat(3000)}`,
  ])("falls back for %j", (value) => {
    expect(safeReturnTo(value)).toBe("/");
  });
});
