/**
 * @file Tests for the sign-in routes together: login starts a handshake, and the callback accepts
 * only the configured owner, matched by account ID, with GitHub's replies faked.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET as login } from "@/app/auth/login/route";

import { GET as callback } from "./route";

const ORIGIN = "https://mokaye.example.app";

type Reply = { status?: number; body: unknown };

/**
 * Replaces `fetch` with a fake GitHub that answers by URL.
 * @param replies - Replies keyed by `METHOD path`, with the host left out.
 * @returns The mock, so a test can see which calls were made.
 */
const fakeGitHub = (replies: Record<string, Reply>) => {
  const mock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    const reply = replies[`${init?.method ?? "GET"} ${url.pathname}`];
    return Response.json(reply?.body ?? {}, { status: reply?.status ?? 404 });
  });
  vi.stubGlobal("fetch", mock);
  return mock;
};

const tokenReply: Reply = {
  body: {
    access_token: "ghu_access",
    expires_in: 28800,
    refresh_token: "ghr_refresh",
    refresh_token_expires_in: 15724800,
  },
  status: 200,
};

/**
 * Starts a sign-in and returns what the callback would receive from the browser.
 * @param stateOverride - A state to send back instead of the real one.
 * @returns The callback request.
 */
const startedSignIn = async (stateOverride?: string): Promise<Request> => {
  const response = await login(new Request(`${ORIGIN}/auth/login?returnTo=/pages/a`));
  const cookie = (response.headers.getSetCookie()[0] ?? "").split(";")[0] ?? "";
  const state = new URL(response.headers.get("location") ?? "").searchParams.get("state");
  return new Request(`${ORIGIN}/auth/callback?code=abc&state=${stateOverride ?? state}`, {
    headers: { cookie },
  });
};

/**
 * Tells whether a response set a live session cookie, as opposed to clearing it.
 * @param response - The callback's response.
 * @returns Whether a non-empty session cookie was set.
 */
const setsSession = (response: Response): boolean =>
  response.headers
    .getSetCookie()
    .some((cookie) => cookie.startsWith("__Host-mokaye-session=") && !cookie.includes("Max-Age=0"));

beforeEach(() => {
  vi.stubEnv("GITHUB_APP_CLIENT_ID", "Iv1.example");
  vi.stubEnv("GITHUB_APP_CLIENT_SECRET", "client-secret");
  vi.stubEnv("SESSION_SECRET", "s".repeat(40));
  vi.stubEnv("OWNER_GITHUB_LOGIN", "Some-Owner");
  vi.stubEnv("APP_ORIGIN", ORIGIN);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("login", () => {
  it("sends the browser to GitHub with PKCE and a sealed cookie", async () => {
    const response = await login(new Request(`${ORIGIN}/auth/login`));
    const target = new URL(response.headers.get("location") ?? "");
    expect(target.origin + target.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(target.searchParams.get("code_challenge_method")).toBe("S256");
    expect(target.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/auth/callback`);
    expect(response.headers.getSetCookie()[0]).toMatch(/^__Host-mokaye-login=.*HttpOnly/);
  });

  it("refuses to start when a setting is missing", async () => {
    vi.stubEnv("OWNER_GITHUB_LOGIN", "");
    await expect(login(new Request(`${ORIGIN}/auth/login`))).rejects.toThrow("OWNER_GITHUB_LOGIN");
  });
});

describe("callback", () => {
  it("signs in the owner and returns to the requested path", async () => {
    fakeGitHub({
      "POST /login/oauth/access_token": tokenReply,
      "GET /user": { status: 200, body: { id: 7, login: "some-owner" } },
      "GET /users/Some-Owner": { status: 200, body: { id: 7, login: "some-owner" } },
    });
    const response = await callback(await startedSignIn());
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/pages/a`);
    expect(setsSession(response)).toBe(true);
    expect(response.headers.getSetCookie().join()).not.toContain("ghu_access");
  });

  it("turns away another account and revokes its token", async () => {
    const github = fakeGitHub({
      "POST /login/oauth/access_token": tokenReply,
      "GET /user": { status: 200, body: { id: 8, login: "someone-else" } },
      "DELETE /applications/Iv1.example/token": { status: 204, body: {} },
    });
    const response = await callback(await startedSignIn());
    expect(response.status).toBe(403);
    expect(setsSession(response)).toBe(false);
    expect(github.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(true);
  });

  it("turns away a login that matches by name but not by ID", async () => {
    fakeGitHub({
      "POST /login/oauth/access_token": tokenReply,
      "GET /user": { status: 200, body: { id: 9, login: "some-owner" } },
      "GET /users/Some-Owner": { status: 200, body: { id: 7, login: "some-owner" } },
      "DELETE /applications/Iv1.example/token": { status: 204, body: {} },
    });
    expect((await callback(await startedSignIn())).status).toBe(403);
  });

  it("lets nobody in when GitHub cannot say who the owner is", async () => {
    fakeGitHub({
      "POST /login/oauth/access_token": tokenReply,
      "GET /user": { status: 200, body: { id: 7, login: "some-owner" } },
      "DELETE /applications/Iv1.example/token": { status: 204, body: {} },
    });
    const response = await callback(await startedSignIn());
    expect(response.status).toBe(403);
    expect(setsSession(response)).toBe(false);
  });

  it("refuses a state that does not match, before calling GitHub", async () => {
    const github = fakeGitHub({});
    const response = await callback(await startedSignIn("forged"));
    expect(response.status).toBe(400);
    expect(github).not.toHaveBeenCalled();
  });

  it("refuses a callback with no sign-in cookie", async () => {
    fakeGitHub({});
    const response = await callback(new Request(`${ORIGIN}/auth/callback?code=abc&state=x`));
    expect(response.status).toBe(400);
  });
});
