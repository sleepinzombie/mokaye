/**
 * @file Finishes sign-in. It checks the handshake, exchanges the code for tokens, accepts only the
 * configured owner and keeps the refresh token in a sealed cookie. The access token is not kept:
 * the browser asks for one from the refresh route when it needs it. Any other account is turned
 * away and its token revoked.
 */

import { getIronSession, webCookies } from "iron-session";

import { getAuthConfig } from "@/lib/auth/config";
import { fetchUser, revokeToken } from "@/lib/auth/github";
import { redirectResponse, textResponse } from "@/lib/auth/http";
import { isOwner } from "@/lib/auth/owner";
import { exchangeCode } from "@/lib/auth/tokens";
import { statesMatch } from "@/lib/auth/pkce";
import { safeReturnTo } from "@/lib/auth/return-to";
import {
  loginOptions,
  sessionOptions,
  sessionTtlSeconds,
  type LoginAttempt,
  type SessionData,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const RETRY = "Go to /auth/login to try again.";

/**
 * Handles `GET /auth/callback`.
 * @param request - The request GitHub redirected the browser to.
 * @returns A redirect into the app with the session cookie, or a plain-text refusal.
 */
export const GET = async (request: Request): Promise<Response> => {
  const config = getAuthConfig();
  const headers = new Headers();
  const cookies = webCookies(request, headers);

  // The sign-in cookie is single-use: it is cleared whatever happens next.
  const attempt = await getIronSession<LoginAttempt>(cookies, loginOptions(config));
  const { state: expectedState, verifier, returnTo } = attempt;
  attempt.destroy();

  // Failures before an account is known leave any existing session alone, so a link to this
  // route from another site cannot sign anyone out.
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  if (params.has("error")) {
    return textResponse(400, `Sign-in was cancelled. ${RETRY}`, headers);
  }
  if (!expectedState || !verifier || !code || !statesMatch(expectedState, params.get("state"))) {
    return textResponse(
      400,
      `Sign-in failed: the request could not be verified. ${RETRY}`,
      headers,
    );
  }

  const tokens = await exchangeCode(config, code, verifier);
  if (!tokens?.refreshToken) {
    if (tokens) {
      await revokeToken(config, tokens.accessToken);
    }
    return textResponse(502, `Sign-in failed: GitHub did not complete it. ${RETRY}`, headers);
  }

  const user = await fetchUser(tokens.accessToken);
  if (!user) {
    await revokeToken(config, tokens.accessToken);
    return textResponse(
      502,
      `Sign-in failed: GitHub did not return the account. ${RETRY}`,
      headers,
    );
  }

  // The options need a positive lifetime even when the answer is to refuse, so a token that
  // is about to expire gets a placeholder and is turned away below.
  const ttl = sessionTtlSeconds(tokens.refreshTokenExpiresAt);
  const session = await getIronSession<SessionData>(cookies, sessionOptions(config, ttl || 1));
  if (ttl === 0 || !(await isOwner(config, tokens.accessToken, user))) {
    // Whatever session this browser had ends here too, because someone else just signed in.
    await revokeToken(config, tokens.accessToken);
    session.destroy();
    return textResponse(403, "This GitHub account is not allowed to use Mokaye.", headers);
  }

  // Every field is set, so nothing from an earlier session in this browser carries over.
  session.userId = user.id;
  session.login = user.login;
  session.refreshToken = tokens.refreshToken;
  session.refreshTokenExpiresAt = tokens.refreshTokenExpiresAt;
  session.signedInAt = Date.now();
  await session.save();

  return redirectResponse(`${config.appOrigin}${safeReturnTo(returnTo)}`, headers);
};
