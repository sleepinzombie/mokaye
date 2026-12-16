/**
 * @file Tests for the proxy: every response carries a policy with a fresh nonce, and the same nonce
 * is handed to the page in the request headers so Next.js can stamp it on the scripts it renders.
 */

import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { config, proxy } from "./proxy";

/**
 * Pulls the nonce out of a policy header.
 * @param policy - The header value.
 * @returns The nonce.
 */
const nonceOf = (policy: string | null): string | undefined =>
  policy?.match(/'nonce-([^']+)'/)?.[1];

describe("proxy", () => {
  it("sets the policy on the response", () => {
    const response = proxy(new NextRequest("https://mokaye.example.app/"));
    const policy = response.headers.get("content-security-policy");
    expect(policy).toContain("connect-src 'self' https://api.github.com");
    expect(nonceOf(policy)).toBeDefined();
  });

  it("gives each request its own nonce", () => {
    const first = proxy(new NextRequest("https://mokaye.example.app/"));
    const second = proxy(new NextRequest("https://mokaye.example.app/"));
    expect(nonceOf(first.headers.get("content-security-policy"))).not.toBe(
      nonceOf(second.headers.get("content-security-policy")),
    );
  });

  it("forwards the same nonce to the page in the request headers", () => {
    const response = proxy(new NextRequest("https://mokaye.example.app/"));
    const forwarded = response.headers.get("x-middleware-request-x-nonce");
    expect(forwarded).toBe(nonceOf(response.headers.get("content-security-policy")));
    expect(response.headers.get("x-middleware-request-content-security-policy")).toBe(
      response.headers.get("content-security-policy"),
    );
  });

  it("skips only the files Next.js builds", () => {
    const [matcher] = config.matcher;
    /**
     * Tells whether the proxy would run for a path.
     * @param path - The request path.
     * @returns Whether the matcher accepts it.
     */
    const matches = (path: string): boolean => new RegExp(`^${matcher}$`).test(path);
    expect(matches("/")).toBe(true);
    expect(matches("/auth/login")).toBe(true);
    expect(matches("/favicon.ico.html")).toBe(true);
    expect(matches("/_next/static/chunks/a.js")).toBe(false);
    expect(matches("/favicon.ico")).toBe(false);
  });
});
