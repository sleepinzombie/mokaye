/**
 * @file Shared setup for tests that sign in against a faked GitHub: the environment, a fake `fetch`
 * that answers by path, GitHub's token reply and a helper that completes a sign-in and hands back
 * the session cookie.
 */

import { afterEach, beforeEach, vi } from "vitest";

import { GET as callback } from "@/app/auth/callback/route";
import { GET as login } from "@/app/auth/login/route";

export const ORIGIN = "https://mokaye.example.app";
export const SESSION = "__Host-mokaye-session";

/**
 * Replaces `fetch` with a fake GitHub that answers by path, in order for repeated paths.
 * @param replies - Replies per `METHOD path`; each is used once, the last one repeats.
 * @returns The mock.
 */
export const fakeGitHub = (replies: Record<string, (Response | Error)[]>) => {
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
export const grant = (access: string, refresh: string): Response =>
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
export const signedInCookie = async (): Promise<string> => {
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

/** GitHub's replies for a sign-in by the configured owner. */
export const signInReplies = {
  "POST /login/oauth/access_token": [grant("ghu_1", "ghr_1")],
  "GET /user": [Response.json({ id: 7, login: "some-owner" })],
  "GET /users/some-owner": [Response.json({ id: 7, login: "some-owner" })],
};

/** Sets a complete sign-in environment around each test and restores everything afterwards. */
export const stubSignInEnvironment = (): void => {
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
};
