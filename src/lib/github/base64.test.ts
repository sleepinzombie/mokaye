/**
 * @file Tests for base64 encoding of file contents.
 */

import { describe, expect, it } from "vitest";

import { toBase64 } from "./base64";

describe("toBase64", () => {
  it("encodes plain text", () => {
    expect(toBase64("format: 1\n")).toBe("Zm9ybWF0OiAxCg==");
  });

  it("encodes characters beyond Latin-1 through their UTF-8 bytes", () => {
    const text = "✅ Tasks 🔖 wörld";
    expect(Buffer.from(toBase64(text), "base64").toString("utf8")).toBe(text);
  });
});
