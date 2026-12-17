/**
 * @file A hook that gives a component the current GitHub access token: it fetches one on load, keeps
 * it fresh by refreshing a little before it expires, and says when the user has to sign in again.
 * The token is held in memory only.
 */

"use client";

import { useCallback, useEffect, useState } from "react";

import { browserTokenStore } from "@/lib/auth/browser-token";
import { EXPIRY_MARGIN_MS, type TokenResult } from "@/lib/auth/token-store";

/** What the hook reports: loading until the first answer, then the token or why there is none. */
export type AccessTokenState = TokenResult | { status: "loading" };

// A failed refresh is tried again after this long, because it may be a passing network problem.
const RETRY_MS = 15 * 1000;

/**
 * Keeps an access token available to a component.
 * @returns The state, and `retry` to ask again after an error.
 */
export const useAccessToken = (): { state: AccessTokenState; retry: () => void } => {
  const [state, setState] = useState<AccessTokenState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    browserTokenStore()
      .getToken()
      .then((result) => {
        if (!active) {
          return;
        }
        setState(result);
        if (result.status === "signed-in") {
          timer = setTimeout(
            () => setAttempt((n) => n + 1),
            Math.max(result.expiresAt - Date.now() - EXPIRY_MARGIN_MS, 1000),
          );
        } else if (result.status === "error") {
          timer = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS);
        }
      });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
};
