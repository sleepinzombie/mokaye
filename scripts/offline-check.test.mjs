/**
 * @file Tests for the logic of the offline check that needs no browser: how a page load is classified and
 * what the fake network answers.
 */

import { describe, expect, it } from "vitest";

import { classifyLoad, fakeReply } from "./offline-check.mjs";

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

describe("fakeReply", () => {
  it("answers the token refresh with a signed-in token that is good for a while", () => {
    const reply = fakeReply(`${ORIGIN}/auth/refresh`, "POST", {});
    const token = JSON.parse(reply?.body ?? "{}");
    expect(reply?.status).toBe(200);
    expect(token.login).toBe("check-user");
    expect(token.expiresAt).toBeGreaterThan(Date.now() + 600_000);
  });

  it("answers GitHub with an app installed nowhere", () => {
    const reply = fakeReply("https://api.github.com/user/installations?per_page=100", "GET", {});
    expect(JSON.parse(reply?.body ?? "{}")).toEqual({ installations: [] });
  });

  it("answers a preflight to GitHub with the headers the page asked for", () => {
    const reply = fakeReply("https://api.github.com/user/installations", "OPTIONS", {
      "Access-Control-Request-Headers": "authorization,accept",
    });
    expect(reply?.status).toBe(204);
    expect(reply?.headers["access-control-allow-headers"]).toBe("authorization,accept");
  });

  it("leaves every other request alone", () => {
    expect(fakeReply(`${ORIGIN}/settings`, "GET", {})).toBeNull();
    expect(fakeReply("https://example.com/x", "GET", {})).toBeNull();
  });
});
