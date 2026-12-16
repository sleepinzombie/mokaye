/**
 * @file Tests for the Content Security Policy: the directives that protect the access token are
 * present, the nonce is unique per response, and development differs from production only where
 * it has to.
 */

import { describe, expect, it } from "vitest";

import { contentSecurityPolicy, createNonce } from "./csp";

/**
 * Reads one directive's sources out of a policy.
 * @param policy - The header value.
 * @param name - The directive name.
 * @returns The sources listed for it, or `undefined` when the directive is absent.
 */
const directive = (policy: string, name: string): string[] | undefined =>
  policy
    .split("; ")
    .find((part) => part.startsWith(`${name} `))
    ?.split(" ")
    .slice(1);

describe("createNonce", () => {
  it("is new every time", () => {
    expect(createNonce()).not.toBe(createNonce());
    expect(createNonce()).toMatch(/^[A-Za-z0-9+/]{22}==$/);
  });
});

describe("contentSecurityPolicy in production", () => {
  const policy = contentSecurityPolicy("abc", false);

  it("limits connections to the app and the GitHub API", () => {
    expect(directive(policy, "connect-src")).toEqual(["'self'", "https://api.github.com"]);
  });

  it("runs scripts only with the nonce, and never allows eval or inline scripts", () => {
    expect(directive(policy, "script-src")).toEqual(["'self'", "'nonce-abc'", "'strict-dynamic'"]);
    expect(policy).not.toContain("unsafe-eval");
    expect(directive(policy, "script-src")).not.toContain("'unsafe-inline'");
  });

  it("allows style elements only with the nonce", () => {
    expect(directive(policy, "style-src")).toEqual(["'self'", "'nonce-abc'"]);
  });

  it("blocks plugins, base rewrites and framing, and upgrades insecure requests", () => {
    expect(directive(policy, "object-src")).toEqual(["'none'"]);
    expect(directive(policy, "base-uri")).toEqual(["'none'"]);
    expect(directive(policy, "frame-ancestors")).toEqual(["'none'"]);
    expect(policy).toContain("upgrade-insecure-requests");
  });

  it("names no third-party origin besides GitHub", () => {
    const origins = policy.match(/https?:\/\/[^\s;]+/g);
    expect(origins).toEqual(["https://api.github.com"]);
  });
});

describe("contentSecurityPolicy in development", () => {
  const policy = contentSecurityPolicy("abc", true);

  it("allows eval and inline styles for the dev tools, and stays on plain HTTP", () => {
    expect(directive(policy, "script-src")).toContain("'unsafe-eval'");
    expect(directive(policy, "style-src")).toContain("'unsafe-inline'");
    expect(policy).not.toContain("upgrade-insecure-requests");
  });

  it("still limits connections", () => {
    expect(directive(policy, "connect-src")).toEqual(["'self'", "https://api.github.com"]);
  });
});
