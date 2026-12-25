/**
 * @file Tests for the logic of the offline check that needs no browser: how a page load is classified.
 */

import { describe, expect, it } from "vitest";

import { classifyLoad } from "./offline-check.mjs";

const ORIGIN = "http://localhost:3000";

/**
 * Builds what the browser saw for a page.
 * @param {Partial<import("./offline-check.mjs").Observation>} [parts] - What differs from a loaded app page.
 * @returns {import("./offline-check.mjs").Observation} The observation.
 */
const seen = (parts = {}) => ({
  errorText: undefined,
  url: `${ORIGIN}/`,
  title: "Mokaye",
  text: "Mokaye is not installed on a repository yet",
  html: "<html></html>",
  ...parts,
});

describe("classifyLoad", () => {
  it("recognises the app", () => {
    expect(classifyLoad(seen(), ORIGIN)).toBe("app");
  });

  it("recognises the offline page from the document the worker served", () => {
    const html = "<h1>This page is not available offline</h1>";
    expect(classifyLoad(seen({ html }), ORIGIN)).toBe("offline-page");
  });

  it("recognises the offline page from what is drawn", () => {
    const text = "This page is not available offline";
    expect(classifyLoad(seen({ text }), ORIGIN)).toBe("offline-page");
  });

  it("treats a failed navigation as the browser's error page", () => {
    expect(classifyLoad(seen({ errorText: "net::ERR_CONNECTION_REFUSED" }), ORIGIN)).toBe(
      "browser-error",
    );
  });

  it("treats a page on another address as the browser's error page", () => {
    expect(classifyLoad(seen({ url: "chrome-error://chromewebdata/" }), ORIGIN)).toBe(
      "browser-error",
    );
  });

  it("does not call a page with another title the app", () => {
    expect(classifyLoad(seen({ title: "Something else" }), ORIGIN)).toBe("unknown");
  });
});
