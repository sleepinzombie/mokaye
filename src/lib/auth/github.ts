/**
 * @file Calls to GitHub for sign-in: building the authorisation link, exchanging the code for
 * tokens, reading accounts and revoking a token. Each call returns `null` or `false` on failure
 * and logs only the step and a status, never a token, a code or a response body.
 */

import { callbackUrl, type AuthConfig } from "./config";

const OAUTH_BASE = "https://github.com/login/oauth";
const API_BASE = "https://api.github.com";
const API_VERSION = "2026-03-10";
const REQUEST_TIMEOUT_MS = 10_000;

/** The tokens GitHub hands out for one authorisation. */
export type TokenSet = {
  accessToken: string;
  accessTokenExpiresAt?: number;
  refreshToken?: string;
  refreshTokenExpiresAt?: number;
};

/** A GitHub account, as far as sign-in needs it. */
export type GitHubUser = {
  id: number;
  login: string;
};

/**
 * Logs that a step failed, without any value that could be secret.
 * @param step - What was being done.
 * @param detail - A status code or a short, fixed phrase.
 */
const logFailure = (step: string, detail?: string | number): void => {
  console.error(`Sign-in: ${step} failed${detail === undefined ? "" : ` (${detail})`}.`);
};

/**
 * Turns a lifetime in seconds from GitHub into a timestamp.
 * @param seconds - The `expires_in` style value.
 * @param now - The current time in milliseconds.
 * @returns The expiry time, or `undefined` when GitHub gave none.
 */
const expiresAt = (seconds: unknown, now: number): number | undefined =>
  typeof seconds === "number" && seconds > 0 ? now + seconds * 1000 : undefined;

/**
 * Headers for a call to the GitHub API.
 * @param authorization - The `Authorization` header value.
 * @returns The headers.
 */
const apiHeaders = (authorization: string): Record<string, string> => ({
  Accept: "application/vnd.github+json",
  Authorization: authorization,
  "User-Agent": "Mokaye",
  "X-GitHub-Api-Version": API_VERSION,
});

/**
 * Builds the link that sends the browser to GitHub to authorise the app.
 * @param config - The validated settings.
 * @param attempt - The state and the PKCE challenge for this attempt.
 * @param attempt.state - The random state to be echoed back.
 * @param attempt.codeChallenge - The PKCE challenge derived from the verifier.
 * @returns The authorisation URL.
 */
export const authorizeUrl = (
  config: AuthConfig,
  { state, codeChallenge }: { state: string; codeChallenge: string },
): string => {
  const url = new URL(`${OAUTH_BASE}/authorize`);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: callbackUrl(config),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    allow_signup: "false",
  }).toString();
  return url.toString();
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
        code,
        redirect_uri: callbackUrl(config),
        code_verifier: codeVerifier,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      logFailure("token exchange", response.status);
      return null;
    }
    // GitHub reports a refused code with a 200 status and an `error` field instead of a token.
    const body = (await response.json()) as Record<string, unknown>;
    if (typeof body.access_token !== "string" || body.access_token === "") {
      logFailure("token exchange", "no token returned");
      return null;
    }
    return {
      accessToken: body.access_token,
      accessTokenExpiresAt: expiresAt(body.expires_in, now),
      refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : undefined,
      refreshTokenExpiresAt: expiresAt(body.refresh_token_expires_in, now),
    };
  } catch {
    logFailure("token exchange");
    return null;
  }
};

/**
 * Reads an account from GitHub: the signed-in one, or another by login.
 * @param accessToken - The user's access token.
 * @param login - A login to look up. Omit it to read the account the token belongs to.
 * @returns The account, or `null` when GitHub does not return one.
 */
export const fetchUser = async (
  accessToken: string,
  login?: string,
): Promise<GitHubUser | null> => {
  const path = login === undefined ? "/user" : `/users/${encodeURIComponent(login)}`;
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: apiHeaders(`Bearer ${accessToken}`),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      logFailure("reading an account", response.status);
      return null;
    }
    const body = (await response.json()) as Record<string, unknown>;
    if (!Number.isSafeInteger(body.id) || typeof body.login !== "string") {
      logFailure("reading an account", "unexpected response");
      return null;
    }
    return { id: body.id as number, login: body.login };
  } catch {
    logFailure("reading an account");
    return null;
  }
};

/**
 * Revokes an access token at GitHub, so it stops working at once.
 * @param config - The validated settings.
 * @param accessToken - The token to revoke.
 * @returns Whether the token is now invalid.
 */
export const revokeToken = async (config: AuthConfig, accessToken: string): Promise<boolean> => {
  try {
    const credentials = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
    const response = await fetch(
      `${API_BASE}/applications/${encodeURIComponent(config.clientId)}/token`,
      {
        method: "DELETE",
        headers: {
          ...apiHeaders(`Basic ${credentials}`),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ access_token: accessToken }),
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      },
    );
    // 404 means the token was already invalid, which is the outcome revoking is for.
    if (response.status === 204 || response.status === 404) {
      return true;
    }
    logFailure("revoking the token", response.status);
    return false;
  } catch {
    logFailure("revoking the token");
    return false;
  }
};
