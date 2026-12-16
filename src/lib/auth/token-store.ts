/**
 * @file The browser side of token refresh. The access token lives in memory only and is fetched from
 * `/auth/refresh`. Because GitHub rotates the refresh token on every use, two refreshes at once
 * would spend the same token twice and end the session, so refreshes run one at a time across all
 * tabs (a Web Lock), and a tab that refreshed shares the new token with the others over a
 * broadcast channel instead of making them refresh again.
 */

/** What asking for an access token came to. */
export type TokenResult =
  | { status: "signed-in"; accessToken: string; expiresAt: number; login: string }
  | { status: "signed-out" }
  | { status: "error" };

/** The pieces a token store needs from the browser, so tests can supply their own. */
export type TokenEnvironment = {
  fetch: typeof fetch;
  now: () => number;
  withLock: <T>(work: () => Promise<T>) => Promise<T>;
  channel: {
    postMessage: (message: unknown) => void;
    onmessage: ((event: { data: unknown }) => void) | null;
  } | null;
};

/** A token kept in memory with the time it stops being good. */
type Cached = { accessToken: string; expiresAt: number; login: string };

// A token this close to expiry is replaced before it is handed out.
export const EXPIRY_MARGIN_MS = 60 * 1000;

export const REFRESH_URL = "/auth/refresh";

/**
 * Checks that a value from the network or another tab is a usable token.
 * @param value - The parsed value.
 * @returns Whether it has a token, an expiry time and the account it belongs to.
 */
const isCached = (value: unknown): value is Cached =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Cached).accessToken === "string" &&
  Number.isFinite((value as Cached).expiresAt) &&
  typeof (value as Cached).login === "string";

/**
 * Creates a store that hands out access tokens, refreshing them when needed.
 * @param env - The browser pieces to use.
 * @returns `getToken`, which returns a valid token or says the user is signed out, and `clear`,
 * which forgets the token in this tab.
 */
export const createTokenStore = (env: TokenEnvironment) => {
  let cached: Cached | null = null;

  /**
   * Tells whether the token in memory can still be used.
   * @returns Whether it exists and is not about to expire.
   */
  const isFresh = (): boolean => cached !== null && cached.expiresAt - env.now() > EXPIRY_MARGIN_MS;

  /**
   * Takes a token another tab shared, or forgets it when that tab signed out.
   * @param event - The message, whose `data` is a token or `null`.
   * @param event.data - The shared value.
   */
  const onShared = (event: { data: unknown }): void => {
    cached = isCached(event.data) ? event.data : null;
  };
  if (env.channel) {
    env.channel.onmessage = onShared;
  }

  /**
   * Asks the server for a new token. Must run inside the lock.
   * @returns The result, which is remembered and shared when it is a token.
   */
  const refresh = async (): Promise<TokenResult> => {
    try {
      const response = await env.fetch(REFRESH_URL, { method: "POST", cache: "no-store" });
      if (response.status === 401) {
        cached = null;
        env.channel?.postMessage(null);
        return { status: "signed-out" };
      }
      const body: unknown = response.ok ? await response.json() : null;
      if (!isCached(body)) {
        return { status: "error" };
      }
      cached = { accessToken: body.accessToken, expiresAt: body.expiresAt, login: body.login };
      env.channel?.postMessage(cached);
      return { status: "signed-in", ...cached };
    } catch {
      return { status: "error" };
    }
  };

  /**
   * Returns a token that is good for at least a minute, refreshing if the one in memory is not.
   * @returns The token, `signed-out` when the session is over, or `error` for a failure that may pass.
   */
  const getToken = async (): Promise<TokenResult> => {
    if (isFresh() && cached) {
      return { status: "signed-in", ...cached };
    }
    // Another tab may have refreshed while this one waited for the lock.
    return env.withLock(async () =>
      isFresh() && cached ? { status: "signed-in", ...cached } : refresh(),
    );
  };

  /** Forgets the token held in this tab. */
  const clear = (): void => {
    cached = null;
  };

  return { getToken, clear };
};
