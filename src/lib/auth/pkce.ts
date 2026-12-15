/**
 * @file The random values and checks behind the sign-in handshake: an unguessable state that ties
 * the callback to the browser that started it, and a PKCE verifier and challenge that stop a stolen
 * authorisation code from being exchanged by anyone else.
 */

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Creates the random state value sent to GitHub and kept in the sign-in cookie.
 * @returns 256 random bits, URL-safe.
 */
export const createState = (): string => randomBytes(32).toString("base64url");

/**
 * Creates the PKCE code verifier, a secret that stays in the sign-in cookie until the code exchange.
 * @returns 256 random bits, URL-safe.
 */
export const createCodeVerifier = (): string => randomBytes(32).toString("base64url");

/**
 * Derives the PKCE challenge GitHub is given, the S256 transform of the verifier.
 * @param verifier - The code verifier.
 * @returns The base64url SHA-256 of the verifier.
 */
export const createCodeChallenge = (verifier: string): string =>
  createHash("sha256").update(verifier, "ascii").digest("base64url");

/**
 * Compares the state the callback received with the one stored, without leaking where they differ.
 * @param expected - The state kept in the sign-in cookie.
 * @param received - The state GitHub sent back.
 * @returns Whether both exist and are equal.
 */
export const statesMatch = (expected: string, received: string | null | undefined): boolean => {
  if (!expected || !received) {
    return false;
  }
  // Hashing first gives both sides the same length, which timingSafeEqual requires.
  /**
   * Hashes a value to a fixed length.
   * @param value - The text to hash.
   * @returns The SHA-256 digest.
   */
  const digest = (value: string): Buffer => createHash("sha256").update(value, "utf8").digest();
  return timingSafeEqual(digest(expected), digest(received));
};
