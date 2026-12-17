/**
 * @file The Content Security Policy sent with every page. It is the main defence against a script
 * from outside stealing the access token held in memory: scripts run only with this response's
 * nonce, and the page may talk only to the app itself and to the GitHub API, where the content
 * repository is read and written. Nothing from a third party loads.
 */

import { randomBytes } from "node:crypto";

/** The GitHub API, the one outside origin the browser may call. */
export const GITHUB_API_ORIGIN = "https://api.github.com";

/**
 * Creates the nonce for one response. It must be new every time, or it protects nothing.
 * @returns 128 random bits, base64 encoded.
 */
export const createNonce = (): string => randomBytes(16).toString("base64");

/**
 * Builds the policy for one response.
 *
 * Style attributes are allowed because the shell sizes itself with one and a style attribute
 * cannot run script. Style elements still need the nonce. Development also allows `eval`, which
 * React uses there to rebuild server stack traces and which production never needs.
 * @param nonce - The nonce for this response.
 * @param isDev - Whether the app runs in development.
 * @returns The header value.
 */
export const contentSecurityPolicy = (nonce: string, isDev: boolean): string =>
  [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    isDev ? "style-src 'self' 'unsafe-inline'" : `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self' ${GITHUB_API_ORIGIN}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
