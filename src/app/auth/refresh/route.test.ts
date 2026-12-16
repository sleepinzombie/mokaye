/**
 * @file Tests for the refresh route: it trades the sealed refresh token for an access token, stores
 * the rotated refresh token, and ends the session only when GitHub refuses the token.
 */

import { describe, expect, it, vi } from "vitest";

import {
  ORIGIN,
  SESSION,
  fakeGitHub,
  grant,
  signInReplies,
  signedInCookie,
  stubSignInEnvironment,
} from "@/test/sign-in";

import { POST } from "./route";

/**
 * Builds a refresh request from the app itself.
 * @param cookie - The session cookie.
 * @param origin - The request's origin header.
 * @returns The request.
 */
const refreshRequest = (cookie: string, origin: string = ORIGIN): Request =>
  new Request(`${ORIGIN}/auth/refresh`, { method: "POST", headers: { cookie, origin } });

stubSignInEnvironment();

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
