/**
 * @file Tests for reading and classifying the content format version.
 */

import { describe, expect, it } from "vitest";

import { classifyFormat, readFormat } from "./content-format";

describe("readFormat", () => {
  it("reads the version next to other settings", () => {
    expect(readFormat("format: 1\nfavourites: [a, b]\n")).toBe(1);
  });

  it.each([
    "",
    "just text",
    "- format: 1",
    "format: one",
    "format: 1.5",
    "format: 0",
    "format: -2",
    "format: [1",
    "favourites: []",
  ])("returns null for %j", (text) => {
    expect(readFormat(text)).toBeNull();
  });
});

describe("classifyFormat", () => {
  it("accepts the version the app supports", () => {
    expect(classifyFormat("format: 1\n")).toBe("supported");
  });

  it("refuses a newer version", () => {
    expect(classifyFormat("format: 2\n")).toBe("newer");
  });

  it("marks a lower version for migration", () => {
    expect(classifyFormat("format: 1\n", 2)).toBe("older");
  });

  it("reports a missing marker", () => {
    expect(classifyFormat(null)).toBe("missing");
  });

  it("reports a marker without a usable version", () => {
    expect(classifyFormat("format: [1")).toBe("malformed");
    expect(classifyFormat("")).toBe("malformed");
  });
});
