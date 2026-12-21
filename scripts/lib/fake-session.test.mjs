/**
 * @file Tests for what the fake network answers when a script makes a page believe it is signed in.
 */

import { describe, expect, it } from "vitest";

import { fakeReply } from "./fake-session.mjs";

const ORIGIN = "http://localhost:3000";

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
