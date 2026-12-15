/**
 * @file What is kept in the browser's cookies between visits: the signed-in session, which holds the
 * refresh token and nothing else secret, and the short-lived cookie that carries the sign-in
 * handshake from the login route to the callback. Both are sealed by iron-session, so the browser
 * cannot read or change them. The access token is never stored here.
 */

import type { SessionOptions } from "iron-session";

import type { AuthConfig } from "./config";

/** The signed-in session. */
export type SessionData = {
  userId: number;
  login: string;
  refreshToken: string;
  refreshTokenExpiresAt?: number;
  signedInAt: number;
};

/** The handshake in progress between the login route and the callback. */
export type LoginAttempt = {
  state: string;
  verifier: string;
  returnTo: string;
};

// The `__Host-` prefix makes browsers refuse the cookie unless it is Secure, has path `/` and no
// Domain, so no other host can set or shadow it. Browsers treat http://localhost as secure, so
// this works in local development too.
export const SESSION_COOKIE = "__Host-mokaye-session";
export const LOGIN_COOKIE = "__Host-mokaye-login";

export const LOGIN_TTL_SECONDS = 10 * 60;

// GitHub refresh tokens last about six months. This is used only when GitHub does not say.
export const DEFAULT_SESSION_TTL_SECONDS = 180 * 24 * 60 * 60;

// iron-session sets the cookie's Max-Age to the seal's lifetime minus 60 seconds, so a lifetime
// at or below that would give a cookie that expires immediately.
const MIN_TTL_SECONDS = 61;

const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

/**
 * Works out how long the session cookie should live: as long as the refresh token it holds.
 * @param refreshTokenExpiresAt - When the refresh token expires, in milliseconds, if GitHub said.
 * @param now - The current time in milliseconds.
 * @returns The lifetime in seconds, or 0 when the token is already too close to expiry to use.
 */
export const sessionTtlSeconds = (
  refreshTokenExpiresAt: number | undefined,
  now: number = Date.now(),
): number => {
  const ttl =
    refreshTokenExpiresAt === undefined
      ? DEFAULT_SESSION_TTL_SECONDS
      : Math.floor((refreshTokenExpiresAt - now) / 1000);
  return ttl < MIN_TTL_SECONDS ? 0 : ttl;
};

/**
 * Cookie settings for the signed-in session.
 * @param config - The validated settings.
 * @param ttl - The lifetime in seconds, from `sessionTtlSeconds`.
 * @returns Options for iron-session.
 */
export const sessionOptions = (config: AuthConfig, ttl: number): SessionOptions => {
  if (ttl <= 0) {
    throw new Error("A session needs a lifetime above zero.");
  }
  return { cookieName: SESSION_COOKIE, password: config.sessionSecret, ttl, cookieOptions };
};

/**
 * Cookie settings for the sign-in handshake.
 * @param config - The validated settings.
 * @returns Options for iron-session.
 */
export const loginOptions = (config: AuthConfig): SessionOptions => ({
  cookieName: LOGIN_COOKIE,
  password: config.sessionSecret,
  ttl: LOGIN_TTL_SECONDS,
  cookieOptions,
});
