/**
 * @file Tests for the GitHub client, with a fake `fetch` that plays back queued responses.
 */

import { describe, expect, it, vi } from "vitest";

import type { TokenResult } from "@/lib/auth/token-store";

import { createGitHubClient } from "./client";
import {
  CONTENTS_CLASSIC,
  CONTENTS_RULESET,
  GRAPHQL_CLASSIC,
  GRAPHQL_RULESET,
} from "@/test/github-protected-branch-replies";

import { isGitHubError } from "./errors";

/**
 * Builds a JSON response.
 * @param body - The body to serialise.
 * @param status - The HTTP status.
 * @param headers - Extra response headers.
 * @returns The response.
 */
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

/**
 * A clock that always says zero.
 * @returns Zero.
 */
const zeroClock = () => 0;

/**
 * Builds a signed-in token result.
 * @param n - A number that makes the token text unique.
 * @returns The result.
 */
const signedIn = (n: number): TokenResult => ({
  status: "signed-in",
  accessToken: `token-${n}`,
  expiresAt: 0,
  login: "owner",
});

/**
 * Builds a client over a queue of responses.
 * @param responses - What `fetch` answers with, in order; an `Error` makes it reject.
 * @param tokens - The tokens handed out in order, repeating the last.
 * @returns The client and the pieces to inspect.
 */
const setup = (responses: (Response | Error)[], tokens: TokenResult[] = []) => {
  const queue = [...responses];
  const fetchMock = vi.fn(async () => {
    const next = queue.shift();
    if (next instanceof Error) throw next;
    return next ?? json({}, 500);
  });
  const list = [...tokens];
  let issued = 0;
  const getToken = vi.fn(async () => list.shift() ?? list[0] ?? signedIn(++issued));
  const invalidate = vi.fn();
  const sleep = vi.fn(async () => undefined);
  const client = createGitHubClient({
    getToken,
    invalidate,
    fetch: fetchMock as unknown as typeof fetch,
    sleep,
    now: zeroClock,
    maxWaitMs: 5000,
  });
  return { client, fetchMock, getToken, invalidate, sleep };
};

/**
 * Runs a call that should fail.
 * @param call - The call.
 * @returns The error it threw.
 */
const failed = async (call: Promise<unknown>) =>
  call.then(
    () => null,
    (error: unknown) => error,
  );

describe("rest", () => {
  it("sends the token and API headers to GitHub and parses the answer", async () => {
    const { client, fetchMock } = setup([json({ ok: true })]);
    await expect(client.rest("/user")).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.github.com/user");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer token-1");
  });

  it("returns undefined for a 204", async () => {
    const { client } = setup([new Response(null, { status: 204 })]);
    await expect(client.rest("/x", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("never sends the token anywhere but GitHub", async () => {
    const { client, fetchMock } = setup([]);
    const error = await failed(client.rest("//evil.example/x"));
    expect(isGitHubError(error, "invalid")).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("retries once with a fresh token after a 401", async () => {
    const { client, invalidate, fetchMock } = setup([json({}, 401), json({ ok: 1 })]);
    await expect(client.rest("/user")).resolves.toEqual({ ok: 1 });
    expect(invalidate).toHaveBeenCalledTimes(1);
    const second = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect((second[1].headers as Record<string, string>).Authorization).toBe("Bearer token-2");
  });

  it("reports unauthorized when the fresh token is refused too", async () => {
    const { client, fetchMock } = setup([json({}, 401), json({ message: "Bad" }, 401)]);
    expect(isGitHubError(await failed(client.rest("/user")), "unauthorized")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("reports signed-out and a failed token fetch", async () => {
    const out = setup([], [{ status: "signed-out" }]);
    expect(isGitHubError(await failed(out.client.rest("/user")), "signed-out")).toBe(true);
    const broken = setup([], [{ status: "error" }]);
    expect(isGitHubError(await failed(broken.client.rest("/user")), "network")).toBe(true);
  });

  it("waits out a short rate limit once and then succeeds", async () => {
    const limited = json({}, 403, { "retry-after": "2" });
    const { client, sleep } = setup([limited, json({ ok: 1 })]);
    await expect(client.rest("/user")).resolves.toEqual({ ok: 1 });
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  it("uses the reset time when no requests remain", async () => {
    const limited = json({}, 403, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "3" });
    const { client, sleep } = setup([limited, json({})]);
    await client.rest("/user");
    expect(sleep).toHaveBeenCalledWith(3000);
  });

  it("reports a long or repeated rate limit with the wait", async () => {
    const long = setup([json({}, 429, { "retry-after": "60" })]);
    const error = await failed(long.client.rest("/user"));
    expect(isGitHubError(error, "rate-limited") && error.retryAfterMs).toBe(60000);
    expect(long.sleep).not.toHaveBeenCalled();
    const twice = setup([
      json({}, 429, { "retry-after": "1" }),
      json({}, 429, { "retry-after": "1" }),
    ]);
    expect(isGitHubError(await failed(twice.client.rest("/user")), "rate-limited")).toBe(true);
  });

  it.each([
    [403, "forbidden"],
    [404, "not-found"],
    [409, "conflict"],
    [422, "invalid"],
    [502, "server"],
  ] as const)("maps %i to %s and keeps GitHub's message", async (status, kind) => {
    const { client } = setup([json({ message: "Because" }, status)]);
    const error = await failed(client.rest("/x"));
    expect(isGitHubError(error, kind) && error.message).toBe("Because");
  });

  it("reports a network failure without the cause", async () => {
    const { client } = setup([new TypeError("secret detail")]);
    const error = await failed(client.rest("/x"));
    expect(isGitHubError(error, "network") && error.message).not.toContain("secret");
  });
});

describe("graphql", () => {
  it("returns data and posts the query with its variables", async () => {
    const { client, fetchMock } = setup([json({ data: { viewer: 1 } })]);
    await expect(client.graphql("query { viewer }", { a: 1 })).resolves.toEqual({ viewer: 1 });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.github.com/graphql");
    expect(JSON.parse(init.body as string)).toEqual({
      query: "query { viewer }",
      variables: { a: 1 },
    });
  });

  it("throws errors that arrive with a 200, even beside data", async () => {
    const notFound = setup([json({ data: null, errors: [{ type: "NOT_FOUND", message: "No" }] })]);
    expect(isGitHubError(await failed(notFound.client.graphql("q")), "not-found")).toBe(true);
    const other = setup([json({ data: { a: 1 }, errors: [{ message: "Oops" }] })]);
    expect(isGitHubError(await failed(other.client.graphql("q")), "graphql")).toBe(true);
    const limited = setup([json({ errors: [{ type: "RATE_LIMITED", message: "Slow" }] })]);
    expect(isGitHubError(await failed(limited.client.graphql("q")), "rate-limited")).toBe(true);
    const denied = setup([json({ errors: [{ type: "FORBIDDEN", message: "Not allowed" }] })]);
    expect(isGitHubError(await failed(denied.client.graphql("q")), "forbidden")).toBe(true);
  });
});

describe("a refusal because the branch is protected", () => {
  it.each([
    ["the Contents API with a classic rule", CONTENTS_CLASSIC],
    ["the Contents API with a ruleset", CONTENTS_RULESET],
  ])("is recognised from %s", async (_name, reply) => {
    const { client } = setup([json(reply.body, reply.status)]);
    const error = await client.rest("/x").catch((e: unknown) => e);
    expect(isGitHubError(error, "protected-branch")).toBe(true);
  });

  it.each([
    ["a classic rule", GRAPHQL_CLASSIC],
    ["a ruleset, which GitHub types as FORBIDDEN", GRAPHQL_RULESET],
  ])("is recognised from GraphQL with %s", async (_name, reply) => {
    const { client } = setup([json(reply)]);
    const error = await client.graphql("query").catch((e: unknown) => e);
    expect(isGitHubError(error, "protected-branch")).toBe(true);
  });

  it("leaves a refusal for a missing permission as forbidden", async () => {
    const rest = setup([json({ message: "Resource not accessible by integration" }, 403)]);
    expect(isGitHubError(await rest.client.rest("/x").catch((e: unknown) => e), "forbidden")).toBe(
      true,
    );
    const gql = setup([
      json({ errors: [{ type: "FORBIDDEN", message: "Resource not accessible by integration" }] }),
    ]);
    expect(isGitHubError(await gql.client.graphql("q").catch((e: unknown) => e), "forbidden")).toBe(
      true,
    );
  });
});
