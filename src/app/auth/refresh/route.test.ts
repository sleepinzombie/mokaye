/**
 * @file Tests for the refresh route: it trades the sealed refresh token for an access token, stores
 * the rotated refresh token, and ends the session only when GitHub refuses the token.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET as login } from "@/app/auth/login/route";
import { GET as callback } from "@/app/auth/callback/route";

import { POST } from "./route";

const ORIGIN = "https://mokaye.example.app";
const SESSION = "__Host-mokaye-session";

/**
 * Replaces `fetch` with a fake GitHub that answers by path, in order for repeated paths.
 * @param replies - Replies per `METHOD path`; each is used once, the last one repeats.
 * @returns The mock.
 */
const fakeGitHub = (replies: Record<string, (Response | Error)[]>) => {
  const mock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${new URL(String(input)).pathname}`;
    const queue = replies[key] ?? [];
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next instanceof Error) {
      throw next;
    }
    return next?.clone() ?? new Response("{}", { status: 404 });
  });
  vi.stubGlobal("fetch", mock);
  return mock;
};

/**
 * Builds GitHub's answer to a token request.
 * @param access - The access token.
 * @param refresh - The refresh token.
 * @returns The response.
 */
const grant = (access: string, refresh: string): Response =>
  Response.json({
    access_token: access,
    expires_in: 28800,
    refresh_token: refresh,
    refresh_token_expires_in: 15724800,
  });

/**
 * Signs the owner in against the fake GitHub and returns the session cookie.
 * @returns The cookie header value for the next request.
 */
const signedInCookie = async (): Promise<string> => {
  const started = await login(new Request(`${ORIGIN}/auth/login`));
  const loginCookie = (started.headers.getSetCookie()[0] ?? "").split(";")[0] ?? "";
  const state = new URL(started.headers.get("location") ?? "").searchParams.get("state");
  const done = await callback(
    new Request(`${ORIGIN}/auth/callback?code=c&state=${state}`, {
      headers: { cookie: loginCookie },
    }),
  );
  return (done.headers.getSetCookie().find((c) => c.startsWith(SESSION)) ?? "").split(";")[0] ?? "";
};

/**
 * Builds a refresh request from the app itself.
 * @param cookie - The session cookie.
 * @param origin - The request's origin header.
 * @returns The request.
 */
const refreshRequest = (cookie: string, origin: string = ORIGIN): Request =>
  new Request(`${ORIGIN}/auth/refresh`, { method: "POST", headers: { cookie, origin } });

const signInReplies = {
  "POST /login/oauth/access_token": [grant("ghu_1", "ghr_1")],
  "GET /user": [Response.json({ id: 7, login: "some-owner" })],
  "GET /users/some-owner": [Response.json({ id: 7, login: "some-owner" })],
};

beforeEach(() => {
  vi.stubEnv("GITHUB_APP_CLIENT_ID", "Iv1.example");
  vi.stubEnv("GITHUB_APP_CLIENT_SECRET", "client-secret");
  vi.stubEnv("SESSION_SECRET", "s".repeat(40));
  vi.stubEnv("OWNER_GITHUB_LOGIN", "some-owner");
  vi.stubEnv("APP_ORIGIN", ORIGIN);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /auth/refresh", () => {
  it("returns a new access token and stores the rotated refresh token", async () => {
    const github = fakeGitHub({ ...signInReplies });
    const cookie = await signedInCookie();
    github.mockClear();
    fakeGitHub({ "POST /login/oauth/access_token": [grant("ghu_2", "ghr_2")] });

    const response = await POST(refreshRequest(cookie));
    const body = (await response.json()) as { accessToken: string; expiresAt: number };
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(body.accessToken).toBe("ghu_2");
    const set = response.headers.getSetCookie().join();
    expect(set).toContain(SESSION);
    expect(set).not.toContain("ghr_2");
    expect(JSON.stringify(body)).not.toContain("ghr_");
  });

  it("sends the stored refresh token, and the next refresh sends the rotated one", async () => {
    fakeGitHub({ ...signInReplies });
    const cookie = await signedInCookie();
    const sent: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        sent.push(JSON.parse(String(init.body)).refresh_token);
        return grant(`ghu_${sent.length + 1}`, `ghr_${sent.length + 1}`);
      }),
    );
    const first = await POST(refreshRequest(cookie));
    const next = (first.headers.getSetCookie()[0] ?? "").split(";")[0] ?? "";
    await POST(refreshRequest(next));
    expect(sent).toEqual(["ghr_1", "ghr_2"]);
  });

  it("ends the session when GitHub refuses the refresh token", async () => {
    fakeGitHub({ ...signInReplies });
    const cookie = await signedInCookie();
    fakeGitHub({
      "POST /login/oauth/access_token": [Response.json({ error: "bad_refresh_token" })],
    });
    const response = await POST(refreshRequest(cookie));
    expect(response.status).toBe(401);
    expect(response.headers.getSetCookie().join()).toContain("Max-Age=0");
  });

  it("keeps the session when GitHub cannot be reached", async () => {
    fakeGitHub({ ...signInReplies });
    const cookie = await signedInCookie();
    fakeGitHub({ "POST /login/oauth/access_token": [new Error("offline")] });
    const response = await POST(refreshRequest(cookie));
    expect(response.status).toBe(503);
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("answers 401 with no session and calls nothing", async () => {
    const github = fakeGitHub({});
    const response = await POST(refreshRequest(""));
    expect(response.status).toBe(401);
    expect(github).not.toHaveBeenCalled();
  });

  it("refuses a request from another origin", async () => {
    const github = fakeGitHub({});
    const response = await POST(refreshRequest("", "https://evil.example"));
    expect(response.status).toBe(403);
    expect(github).not.toHaveBeenCalled();
  });
});
