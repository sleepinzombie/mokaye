/**
 * @file Tests for base64 encoding of file contents.
 */

import { describe, expect, it } from "vitest";

import { fromBase64, toBase64 } from "./base64";

describe("toBase64", () => {
  it("encodes plain text", () => {
    expect(toBase64("format: 1\n")).toBe("Zm9ybWF0OiAxCg==");
  });

  it("encodes characters beyond Latin-1 through their UTF-8 bytes", () => {
    const text = "✅ Tasks 🔖 wörld";
    expect(Buffer.from(toBase64(text), "base64").toString("utf8")).toBe(text);
  });
});

describe("fromBase64", () => {
  it("decodes UTF-8 text and ignores the line breaks GitHub adds", () => {
    const text = "✅ Tasks 🔖 wörld";
    expect(fromBase64(toBase64(text).replace(/(.{8})/g, "$1\n"))).toBe(text);
  });

  it("keeps a byte order mark, which is part of the file", () => {
    expect(fromBase64(toBase64("\uFEFFx"))).toBe("\uFEFFx");
  });

  it("throws for bytes that are not UTF-8 text", () => {
    expect(() => fromBase64(btoa(String.fromCharCode(0xff, 0xfe)))).toThrow();
  });
});
