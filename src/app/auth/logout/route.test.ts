/**
 * @file Tests for the logout route: it revokes the grant at GitHub and clears the session cookie,
 * clears the cookie even when GitHub cannot be reached, and refuses a request from another site.
 */

import { describe, expect, it } from "vitest";

import {
  ORIGIN,
  fakeGitHub,
  grant,
  signInReplies,
  signedInCookie,
  stubSignInEnvironment,
} from "@/test/sign-in";

import { POST } from "./route";

stubSignInEnvironment();

/**
 * Builds a logout request from the app itself.
 * @param cookie - The session cookie.
 * @param origin - The request's origin header.
 * @returns The request.
 */
const logoutRequest = (cookie: string, origin: string = ORIGIN): Request =>
  new Request(`${ORIGIN}/auth/logout`, { method: "POST", headers: { cookie, origin } });

describe("POST /auth/logout", () => {
  it("revokes the token at GitHub and clears the cookie", async () => {
    fakeGitHub({ ...signInReplies });
    const cookie = await signedInCookie();
    const github = fakeGitHub({
      "POST /login/oauth/access_token": [grant("ghu_2", "ghr_2")],
      "DELETE /applications/Iv1.example/token": [new Response(null, { status: 204 })],
    });

    const response = await POST(logoutRequest(cookie));
    expect(response.status).toBe(303);
    expect(response.headers.getSetCookie().join()).toContain("Max-Age=0");
    const revoked = github.mock.calls.find(([, init]) => init?.method === "DELETE");
    expect(JSON.parse(String(revoked?.[1]?.body))).toEqual({ access_token: "ghu_2" });
  });

  it("clears the cookie even when GitHub cannot be reached", async () => {
    fakeGitHub({ ...signInReplies });
    const cookie = await signedInCookie();
    fakeGitHub({ "POST /login/oauth/access_token": [new Error("offline")] });
    const response = await POST(logoutRequest(cookie));
    expect(response.status).toBe(303);
    expect(response.headers.getSetCookie().join()).toContain("Max-Age=0");
  });

  it("calls GitHub for nothing when there is no session", async () => {
    const github = fakeGitHub({});
    const response = await POST(logoutRequest(""));
    expect(response.status).toBe(303);
    expect(github).not.toHaveBeenCalled();
  });

  it("refuses a request from another origin", async () => {
    const github = fakeGitHub({});
    const response = await POST(logoutRequest("", "https://evil.example"));
    expect(response.status).toBe(403);
    expect(github).not.toHaveBeenCalled();
  });
});
