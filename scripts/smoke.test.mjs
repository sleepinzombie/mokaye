/**
 * @file Tests for the smoke script's checks, using canned responses: a correct response passes, and
 * each kind of mistake is reported.
 */

import { describe, expect, it } from "vitest";

import { ROUTES, checkRoute, nonceOf, parseArgs, runSmoke } from "./smoke.mjs";

const POLICY =
  "default-src 'self'; script-src 'self' 'nonce-abc=' 'strict-dynamic'; connect-src 'self' https://api.github.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

/**
 * Builds a response with the headers a correct deployment sends.
 * @param {string} body - The body.
 * @param {ResponseInit} [init] - Status and extra headers.
 * @param {Record<string, string>} [headers] - Headers that replace the defaults.
 * @returns {Response} The response.
 */
const good = (body, init = {}, headers = {}) =>
  new Response(body, {
    ...init,
    headers: {
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "x-frame-options": "DENY",
      "permissions-policy": "camera=(self), microphone=(), geolocation=(), payment=()",
      "content-security-policy": POLICY,
      "cache-control": "private, no-store",
      ...headers,
    },
  });

const home = ROUTES[0];

describe("checkRoute", () => {
  it("accepts a correct page", () => {
    expect(checkRoute(home, good('<script nonce="abc=">'), '<script nonce="abc=">')).toEqual([]);
  });

  it("reports a wrong status, a missing header and a page that ignores the nonce", () => {
    const response = good("<script>", { status: 500 }, { "x-frame-options": "SAMEORIGIN" });
    const problems = checkRoute(home, response, "<script>");
    expect(problems).toContain("status is 500, expected 200");
    expect(problems).toContain('x-frame-options is "SAMEORIGIN"');
    expect(problems).toContain("the page does not use the policy's nonce");
  });

  it("reports a policy that lets scripts connect anywhere", () => {
    const response = good("", {}, { "content-security-policy": "default-src *" });
    expect(checkRoute(ROUTES[3], response, "")).toContain(
      "content-security-policy lacks connect-src 'self' https://api.github.com",
    );
  });

  it("reports a cookie on the refresh refusal", () => {
    const refusal = ROUTES.find((route) => route.noCookie);
    const response = good("", { status: 401 });
    response.headers.append("set-cookie", "a=b");
    expect(checkRoute(refusal, response, "")).toContain("the response sets a cookie");
  });
});

describe("runSmoke", () => {
  it("reports a nonce used twice", async () => {
    /**
     * Answers every route with the same nonce.
     * @param {URL} url - The requested URL.
     * @returns {Promise<Response>} The canned response.
     */
    const fetchImpl = async (url) =>
      good('<script nonce="abc=">', {
        status: new URL(url).pathname.startsWith("/auth") ? 303 : 200,
      });
    const failures = await runSmoke("http://localhost:3000", fetchImpl);
    expect(
      failures.some(({ problems }) => problems.some((p) => p.includes("reuses the nonce"))),
    ).toBe(true);
  });

  it("reports a server that cannot be reached", async () => {
    const failures = await runSmoke("http://localhost:3000", async () => {
      throw new Error("refused");
    });
    expect(failures).toHaveLength(ROUTES.length);
    expect(failures[0].problems[0]).toContain("request failed");
  });
});

describe("nonceOf and parseArgs", () => {
  it("reads the nonce", () => {
    expect(nonceOf(POLICY)).toBe("abc=");
  });

  it("accepts an origin with an optional wait and refuses anything else", () => {
    expect(parseArgs(["http://localhost:3000", "--wait", "30"])).toEqual({
      baseUrl: "http://localhost:3000",
      wait: 30,
    });
    expect(() => parseArgs(["not a url"])).toThrow("Usage");
    expect(() => parseArgs(["http://localhost:3000", "--wait"])).toThrow("Usage");
  });
});
