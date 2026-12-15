/**
 * @file Tests for the sign-in handshake values: the PKCE challenge matches the published test
 * vector, and the state comparison accepts only an exact match.
 */

import { describe, expect, it } from "vitest";

import { createCodeChallenge, createCodeVerifier, createState, statesMatch } from "./pkce";

describe("createCodeChallenge", () => {
  it("matches the S256 example from RFC 7636", () => {
    expect(createCodeChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
  });
});

describe("random values", () => {
  it("differ each time and are URL-safe", () => {
    expect(createState()).not.toBe(createState());
    expect(createCodeVerifier()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});

describe("statesMatch", () => {
  it("accepts an exact match only", () => {
    expect(statesMatch("abc", "abc")).toBe(true);
    expect(statesMatch("abc", "abd")).toBe(false);
    expect(statesMatch("abc", "abcd")).toBe(false);
  });

  it("refuses a missing value on either side", () => {
    expect(statesMatch("", "abc")).toBe(false);
    expect(statesMatch("abc", null)).toBe(false);
    expect(statesMatch("abc", undefined)).toBe(false);
  });
});
