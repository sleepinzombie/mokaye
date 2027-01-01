/**
 * @file Tests for what the service worker keeps.
 */

import { describe, expect, it } from "vitest";

import { isCacheableNavigation, isKeepable, isShellFile, pageCacheKey, WARM_ROUTES } from "./rules";

const OWN = "https://app.example";

describe("isKeepable", () => {
  it.each(["/", "/settings", "/offline", "/authors", "/serwist-notes"])("keeps %s", (path) => {
    expect(isKeepable(path)).toBe(true);
  });

  it.each(["/auth", "/auth/login", "/auth/refresh", "/serwist/sw.js"])("never keeps %s", (path) => {
    expect(isKeepable(path)).toBe(false);
  });
});

describe("isCacheableNavigation", () => {
  it("accepts a page navigation on this origin", () => {
    expect(isCacheableNavigation("navigate", OWN, "/settings", OWN)).toBe(true);
  });

  it.each([
    ["not a navigation", "cors", OWN, "/settings"],
    ["another origin", "navigate", "https://api.github.com", "/settings"],
    ["a sign-in route", "navigate", OWN, "/auth/login"],
    ["the worker", "navigate", OWN, "/serwist/sw.js"],
  ])("rejects %s", (_name, mode, origin, path) => {
    expect(isCacheableNavigation(mode, origin, path, OWN)).toBe(false);
  });
});

describe("isShellFile", () => {
  it.each(["/icon", "/apple-icon", "/manifest.webmanifest", "/icons/192"])("keeps %s", (path) => {
    expect(isShellFile(OWN, path, OWN)).toBe(true);
  });

  it("does not keep other files or another origin's icons", () => {
    expect(isShellFile(OWN, "/robots.txt", OWN)).toBe(false);
    expect(isShellFile("https://example.org", "/icon", OWN)).toBe(false);
  });
});

describe("pageCacheKey", () => {
  it("keeps one copy for every page, whatever its id", () => {
    expect(pageCacheKey(`${OWN}/page?id=a1b2c3d4e5#x`)).toBe(`${OWN}/page`);
    expect(WARM_ROUTES).toContain("/page");
  });
});

describe("WARM_ROUTES", () => {
  it("are all keepable, so warming them never fetches a sign-in route", () => {
    expect(WARM_ROUTES.every(isKeepable)).toBe(true);
  });
});
