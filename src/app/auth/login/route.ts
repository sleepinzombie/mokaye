/**
 * @file Starts sign-in: remembers a fresh state and PKCE verifier in a short-lived sealed cookie and
 * sends the browser to GitHub to authorise the app.
 */

import { getIronSession, webCookies } from "iron-session";

import { getAuthConfig } from "@/lib/auth/config";
import { authorizeUrl } from "@/lib/auth/github";
import { redirectResponse } from "@/lib/auth/http";
import { createCodeChallenge, createCodeVerifier, createState } from "@/lib/auth/pkce";
import { safeReturnTo } from "@/lib/auth/return-to";
import { loginOptions, type LoginAttempt } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Handles `GET /auth/login`. Throws when sign-in is not configured, so no one can start it.
 * @param request - The incoming request, optionally with a `returnTo` path.
 * @returns A redirect to GitHub carrying the sign-in cookie.
 */
export const GET = async (request: Request): Promise<Response> => {
  const config = getAuthConfig();
  const state = createState();
  const verifier = createCodeVerifier();
  const returnTo = safeReturnTo(new URL(request.url).searchParams.get("returnTo"));

  const headers = new Headers();
  const attempt = await getIronSession<LoginAttempt>(
    webCookies(request, headers),
    loginOptions(config),
  );
  attempt.state = state;
  attempt.verifier = verifier;
  attempt.returnTo = returnTo;
  await attempt.save();

  return redirectResponse(
    authorizeUrl(config, { state, codeChallenge: createCodeChallenge(verifier) }),
    headers,
  );
};
