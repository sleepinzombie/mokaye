/**
 * @file Hands the browser a short-lived access token. The refresh token never leaves the sealed cookie:
 * this route trades it with GitHub, stores the new refresh token GitHub returns (the old one stops
 * working at once) and sends back only the new access token and when it expires. It answers only to
 * a POST from this app and is never cached.
 */

import { getIronSession, webCookies } from "iron-session";

import { getAuthConfig } from "@/lib/auth/config";
import { NO_STORE, isSameOriginRequest, textResponse } from "@/lib/auth/http";
import {
  DEFAULT_SESSION_TTL_SECONDS,
  sessionOptions,
  sessionTtlSeconds,
  type SessionData,
} from "@/lib/auth/session";
import { refreshTokens } from "@/lib/auth/tokens";

export const dynamic = "force-dynamic";

// Used only when GitHub does not say how long the access token lasts, so it is refreshed soon.
const FALLBACK_ACCESS_TOKEN_MS = 5 * 60 * 1000;

/**
 * Handles `POST /auth/refresh`.
 * @param request - The incoming request, carrying the session cookie.
 * @returns `{ accessToken, expiresAt, login }` as JSON; 401 when there is no usable session, which also
 * clears the cookie; 503 when GitHub could not be reached, which keeps the session so the caller can retry.
 */
export const POST = async (request: Request): Promise<Response> => {
  const config = getAuthConfig();
  if (!isSameOriginRequest(request, config.appOrigin)) {
    return textResponse(403, "Refreshing must come from Mokaye itself.");
  }

  const headers = new Headers();
  const cookies = webCookies(request, headers);
  const session = await getIronSession<SessionData>(
    cookies,
    sessionOptions(config, DEFAULT_SESSION_TTL_SECONDS),
  );
  if (!session.refreshToken) {
    return textResponse(401, "Not signed in.", headers);
  }

  const now = Date.now();
  const outcome = await refreshTokens(config, session.refreshToken, now);
  if (outcome.kind === "unavailable") {
    return textResponse(503, "GitHub could not be reached. Try again.", headers);
  }
  // A token GitHub refuses is spent or revoked, so the session is over.
  const { tokens } = outcome.kind === "ok" ? outcome : { tokens: null };
  const refreshToken = tokens?.refreshToken ?? session.refreshToken;
  const ttl = sessionTtlSeconds(tokens?.refreshTokenExpiresAt, now);
  if (!tokens || ttl === 0) {
    session.destroy();
    return textResponse(401, "Signed out. Sign in again.", headers);
  }

  // The cookie's lifetime follows the new refresh token, so it is sealed again with new options.
  const renewed = await getIronSession<SessionData>(cookies, sessionOptions(config, ttl));
  renewed.userId = session.userId;
  renewed.login = session.login;
  renewed.signedInAt = session.signedInAt;
  renewed.refreshToken = refreshToken;
  renewed.refreshTokenExpiresAt = tokens.refreshTokenExpiresAt;
  await renewed.save();

  headers.set("Cache-Control", NO_STORE);
  return Response.json(
    {
      accessToken: tokens.accessToken,
      login: session.login,
      expiresAt: tokens.accessTokenExpiresAt ?? now + FALLBACK_ACCESS_TOKEN_MS,
    },
    { headers },
  );
};
