/**
 * @file Ends sign-in on this device. It asks GitHub for a token with the stored refresh token and
 * revokes it, so the grant stops working, then clears the session cookie. A failed revocation
 * never keeps the session alive. It answers only to a POST from this app, so another site cannot
 * sign the owner out.
 */

import { getIronSession, webCookies } from "iron-session";

import { getAuthConfig } from "@/lib/auth/config";
import { revokeToken } from "@/lib/auth/github";
import { isSameOriginRequest, redirectResponse, textResponse } from "@/lib/auth/http";
import { DEFAULT_SESSION_TTL_SECONDS, sessionOptions, type SessionData } from "@/lib/auth/session";
import { refreshTokens } from "@/lib/auth/tokens";

export const dynamic = "force-dynamic";

/**
 * Handles `POST /auth/logout`.
 * @param request - The incoming request.
 * @returns A redirect to the home page that clears the session cookie, or a 403 for a foreign request.
 */
export const POST = async (request: Request): Promise<Response> => {
  const config = getAuthConfig();
  if (!isSameOriginRequest(request, config.appOrigin)) {
    return textResponse(403, "Sign-out must come from Mokaye itself.");
  }

  const headers = new Headers();
  const session = await getIronSession<SessionData>(
    webCookies(request, headers),
    sessionOptions(config, DEFAULT_SESSION_TTL_SECONDS),
  );
  if (session.refreshToken) {
    // Revoking needs an access token, and a refresh is the only way to get one here.
    const outcome = await refreshTokens(config, session.refreshToken);
    if (outcome.kind === "ok") {
      await revokeToken(config, outcome.tokens.accessToken);
    }
  }
  session.destroy();

  return redirectResponse(`${config.appOrigin}/`, headers);
};
