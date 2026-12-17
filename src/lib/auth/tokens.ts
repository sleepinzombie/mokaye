/**
 * @file Calls to GitHub's token endpoint: exchanging the sign-in code for tokens and trading a refresh
 * token for new ones. GitHub rotates the refresh token on every use, so the old one stops working
 * the moment a refresh succeeds. A refresh that GitHub refuses is told apart from one that could
 * not be completed, because only the first means the session is over.
 */

import { callbackUrl, type AuthConfig } from "./config";
import { OAUTH_BASE, REQUEST_TIMEOUT_MS, logFailure } from "./github";

/** The tokens GitHub hands out for one authorisation. */
export type TokenSet = {
  accessToken: string;
  accessTokenExpiresAt?: number;
  refreshToken?: string;
  refreshTokenExpiresAt?: number;
};

/** What asking the token endpoint came to. */
export type TokenOutcome =
  { kind: "ok"; tokens: TokenSet } | { kind: "rejected" } | { kind: "unavailable" };

/**
 * Turns a lifetime in seconds from GitHub into a timestamp.
 * @param seconds - The `expires_in` style value.
 * @param now - The current time in milliseconds.
 * @returns The expiry time, or `undefined` when GitHub gave none.
 */
const expiresAt = (seconds: unknown, now: number): number | undefined =>
  typeof seconds === "number" && seconds > 0 ? now + seconds * 1000 : undefined;

/**
 * Posts a grant to the token endpoint and reads the answer.
 * @param config - The validated settings.
 * @param grant - The grant-specific fields.
 * @param step - What is being done, for the log.
 * @param now - The current time in milliseconds.
 * @returns The tokens, a refusal by GitHub, or `unavailable` when the call could not be completed.
 */
const requestTokens = async (
  config: AuthConfig,
  grant: Record<string, string>,
  step: string,
  now: number,
): Promise<TokenOutcome> => {
  try {
    const response = await fetch(`${OAUTH_BASE}/access_token`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "Mokaye",
      },
      body: JSON.stringify({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        ...grant,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      logFailure(step, response.status);
      return { kind: "unavailable" };
    }
    // GitHub reports a refused code or refresh token with a 200 status and an `error` field.
    const body = (await response.json()) as Record<string, unknown>;
    if (typeof body.access_token !== "string" || body.access_token === "") {
      logFailure(step, "refused");
      return { kind: "rejected" };
    }
    return {
      kind: "ok",
      tokens: {
        accessToken: body.access_token,
        accessTokenExpiresAt: expiresAt(body.expires_in, now),
        refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : undefined,
        refreshTokenExpiresAt: expiresAt(body.refresh_token_expires_in, now),
      },
    };
  } catch {
    logFailure(step);
    return { kind: "unavailable" };
  }
};

/**
 * Exchanges the authorisation code for tokens.
 * @param config - The validated settings.
 * @param code - The code GitHub sent to the callback.
 * @param codeVerifier - The PKCE verifier from the sign-in cookie.
 * @param now - The current time in milliseconds.
 * @returns The tokens, or `null` when GitHub refuses or cannot be reached.
 */
export const exchangeCode = async (
  config: AuthConfig,
  code: string,
  codeVerifier: string,
  now: number = Date.now(),
): Promise<TokenSet | null> => {
  const outcome = await requestTokens(
    config,
    { code, redirect_uri: callbackUrl(config), code_verifier: codeVerifier },
    "token exchange",
    now,
  );
  return outcome.kind === "ok" ? outcome.tokens : null;
};

/**
 * Trades a refresh token for a new access token and a new refresh token.
 * @param config - The validated settings.
 * @param refreshToken - The refresh token from the session cookie.
 * @param now - The current time in milliseconds.
 * @returns The outcome. Only `rejected` means the refresh token is no longer good.
 */
export const refreshTokens = (
  config: AuthConfig,
  refreshToken: string,
  now: number = Date.now(),
): Promise<TokenOutcome> =>
  requestTokens(
    config,
    { grant_type: "refresh_token", refresh_token: refreshToken },
    "token refresh",
    now,
  );
