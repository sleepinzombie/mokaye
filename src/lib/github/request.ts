/**
 * @file Sends one authenticated call to GitHub. It puts the token only on requests to GitHub, replaces
 * the token once after a 401, waits out a short rate limit once, and turns a failed token or a failed
 * connection into a `GitHubError`. It never logs a token.
 */

import { API_BASE, API_VERSION } from "@/lib/auth/github";
import type { TokenResult } from "@/lib/auth/token-store";

import { githubError } from "./errors";
import { rateLimitWait } from "./rate-limit";

/** What the client needs from its surroundings, so tests can supply their own. */
export type GitHubClientOptions = {
  getToken: () => Promise<TokenResult>;
  /** Forgets the cached token so the next `getToken` fetches a new one. */
  invalidate: () => void;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  /** The longest rate limit wait the client sits through; a longer one is reported instead. */
  maxWaitMs?: number;
};

const DEFAULT_MAX_WAIT_MS = 30 * 1000;

/**
 * Waits for a number of milliseconds.
 * @param ms - How long to wait.
 * @returns A promise that resolves afterwards.
 */
const defaultSleep = (ms: number): Promise<void> =>
  new Promise<void>((done) => setTimeout(done, ms));

/**
 * Gets a token for a call.
 * @param options - The client options.
 * @returns The access token.
 */
const authorise = async (options: GitHubClientOptions): Promise<string> => {
  const result = await options.getToken();
  if (result.status === "signed-in") return result.accessToken;
  throw result.status === "signed-out"
    ? githubError("signed-out", "The session has ended.")
    : githubError("network", "Could not get an access token.");
};

/**
 * Creates the function that sends a call.
 * @param options - The client options.
 * @returns `send`, which takes an API path starting with a slash and the request options and returns
 * the response, which may still be a failure for the caller to translate.
 */
export const createSender = (options: GitHubClientOptions) => {
  const doFetch = options.fetch ?? globalThis.fetch.bind(globalThis);
  const sleep = options.sleep ?? defaultSleep;
  const now = options.now ?? Date.now;
  const maxWaitMs = options.maxWaitMs ?? DEFAULT_MAX_WAIT_MS;

  return async (path: string, init: RequestInit): Promise<Response> => {
    if (!path.startsWith("/") || path.startsWith("//")) {
      throw githubError("invalid", "The path must be on the GitHub API.");
    }
    let refreshed = false;
    let waited = false;
    for (;;) {
      const token = await authorise(options);
      let response: Response;
      try {
        response = await doFetch(`${API_BASE}${path}`, {
          ...init,
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${token}`,
            "X-GitHub-Api-Version": API_VERSION,
            ...(init.body ? { "Content-Type": "application/json" } : {}),
          },
        });
      } catch {
        throw githubError("network", "The request to GitHub failed.");
      }
      if (response.status === 401 && !refreshed) {
        refreshed = true;
        options.invalidate();
        continue;
      }
      const wait = rateLimitWait(response, now());
      if (wait === null) return response;
      if (waited || wait > maxWaitMs) {
        throw githubError("rate-limited", "GitHub's rate limit was reached.", {
          status: response.status,
          retryAfterMs: wait,
        });
      }
      waited = true;
      await sleep(wait);
    }
  };
};
