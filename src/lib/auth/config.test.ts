/**
 * @file Tests for the sign-in settings: a complete environment is accepted, and anything missing or
 * malformed is refused with the variable named and no value repeated.
 */

import { describe, expect, it } from "vitest";

import { callbackUrl, getAuthConfig, parseAppOrigin, readAuthConfig, type Env } from "./config";

const valid: Env = {
  GITHUB_APP_CLIENT_ID: "Iv1.example",
  GITHUB_APP_CLIENT_SECRET: "client-secret-value",
  SESSION_SECRET: "x".repeat(32),
  OWNER_GITHUB_LOGIN: "some-owner",
  APP_ORIGIN: "https://mokaye.example.app",
};

/**
 * Copies the valid environment with one variable removed.
 * @param name - The variable to leave out.
 * @returns The environment without it.
 */
const without = (name: string): Env => ({ ...valid, [name]: undefined });

describe("readAuthConfig", () => {
  it("accepts a complete environment", () => {
    const result = readAuthConfig(valid);
    expect(result).toEqual({
      ok: true,
      config: {
        clientId: "Iv1.example",
        clientSecret: "client-secret-value",
        sessionSecret: "x".repeat(32),
        ownerLogin: "some-owner",
        appOrigin: "https://mokaye.example.app",
      },
    });
  });

  it.each([
    "GITHUB_APP_CLIENT_ID",
    "GITHUB_APP_CLIENT_SECRET",
    "SESSION_SECRET",
    "OWNER_GITHUB_LOGIN",
    "APP_ORIGIN",
  ])("refuses a missing %s", (name) => {
    expect(readAuthConfig(without(name))).toEqual({
      ok: false,
      problems: [`${name} is not set.`],
    });
  });

  it("treats a blank owner login as missing, so no account is allowed", () => {
    const result = readAuthConfig({ ...valid, OWNER_GITHUB_LOGIN: "   " });
    expect(result.ok).toBe(false);
  });

  it("reports every problem at once", () => {
    const result = readAuthConfig({});
    expect(result.ok === false && result.problems).toHaveLength(5);
  });

  it("refuses a short session secret without repeating it", () => {
    const result = readAuthConfig({ ...valid, SESSION_SECRET: "too-short" });
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain("too-short");
  });

  it.each(["a,b", "*", "-leading", "trailing-", "double--hyphen", "has space", "a".repeat(40)])(
    "refuses the owner login %j",
    (login) => {
      expect(readAuthConfig({ ...valid, OWNER_GITHUB_LOGIN: login }).ok).toBe(false);
    },
  );
});

describe("parseAppOrigin", () => {
  it("accepts HTTPS and loopback HTTP origins", () => {
    expect(parseAppOrigin("https://example.app")).toBe("https://example.app");
    expect(parseAppOrigin("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it.each([
    "http://example.app",
    "https://example.app/path",
    "https://example.app/?q=1",
    "https://user@example.app",
    "not a url",
  ])("refuses %j", (raw) => {
    expect(parseAppOrigin(raw)).toBeNull();
  });
});

describe("getAuthConfig", () => {
  it("throws an error that names the problems", () => {
    expect(() => getAuthConfig(without("OWNER_GITHUB_LOGIN"))).toThrow(Error);
    expect(() => getAuthConfig(without("OWNER_GITHUB_LOGIN"))).toThrow("OWNER_GITHUB_LOGIN");
  });

  it("builds the callback URL from the origin", () => {
    expect(callbackUrl(getAuthConfig(valid))).toBe("https://mokaye.example.app/auth/callback");
  });
});
