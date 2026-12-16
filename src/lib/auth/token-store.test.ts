/**
 * @file Tests for the token store: it reuses a fresh token, refreshes one at a time, shares a new token
 * with other tabs, and tells a finished session from a passing failure.
 */

import { describe, expect, it, vi } from "vitest";

import { createTokenStore, type TokenEnvironment } from "./token-store";

type Channel = NonNullable<TokenEnvironment["channel"]>;

/**
 * Builds a test environment whose lock runs work one at a time, like the browser's.
 * @param fetcher - The fake network.
 * @param channel - The fake broadcast channel, if any.
 * @returns The environment and the clock to move.
 */
const setup = (fetcher: typeof fetch, channel: Channel | null = null) => {
  const clock = { time: 1_000_000 };
  /**
   * Reads the test clock.
   * @returns The current time in milliseconds.
   */
  const now = (): number => clock.time;
  let queue: Promise<unknown> = Promise.resolve();

  /**
   * Runs work after the work before it, like the browser's lock.
   * @param work - The work to run.
   * @returns What the work returns.
   */
  const withLock = <T>(work: () => Promise<T>): Promise<T> => {
    const next = queue.then(work) as Promise<T>;
    queue = next.catch(() => undefined);
    return next;
  };

  const env: TokenEnvironment = { fetch: fetcher, now, withLock, channel };
  return { env, clock };
};

/**
 * Builds the server's answer to a refresh.
 * @param accessToken - The token to hand out.
 * @param expiresAt - When it expires, in milliseconds.
 * @returns The response.
 */
const tokenResponse = (accessToken: string, expiresAt: number): Response =>
  Response.json({ accessToken, expiresAt, login: "some-owner" });

describe("createTokenStore", () => {
  it("fetches a token, then reuses it until it nears expiry", async () => {
    const fetcher = vi.fn(async () => tokenResponse("a", 1_000_000 + 8 * 3600_000));
    const { env, clock } = setup(fetcher as unknown as typeof fetch);
    const store = createTokenStore(env);
    expect(await store.getToken()).toMatchObject({ status: "signed-in", accessToken: "a" });
    await store.getToken();
    expect(fetcher).toHaveBeenCalledTimes(1);
    clock.time += 8 * 3600_000 - 30_000;
    await store.getToken();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("makes one request for many callers at once", async () => {
    const fetcher = vi.fn(async () => tokenResponse("a", 1_000_000 + 8 * 3600_000));
    const store = createTokenStore(setup(fetcher as unknown as typeof fetch).env);
    const results = await Promise.all([store.getToken(), store.getToken(), store.getToken()]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(results.every((r) => r.status === "signed-in")).toBe(true);
  });

  it("reports a finished session on 401 and forgets the token", async () => {
    const fetcher = vi.fn(async () => new Response("no", { status: 401 }));
    const channel: Channel = { postMessage: vi.fn(), onmessage: null };
    const store = createTokenStore(setup(fetcher as unknown as typeof fetch, channel).env);
    expect(await store.getToken()).toEqual({ status: "signed-out" });
    expect(channel.postMessage).toHaveBeenCalledWith(null);
  });

  it("reports a passing failure as an error, and tries again next time", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response("down", { status: 503 }))
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(tokenResponse("a", 1_000_000 + 8 * 3600_000));
    const store = createTokenStore(setup(fetcher as unknown as typeof fetch).env);
    expect(await store.getToken()).toEqual({ status: "error" });
    expect(await store.getToken()).toEqual({ status: "error" });
    expect(await store.getToken()).toMatchObject({ status: "signed-in" });
  });

  it("refuses a malformed answer", async () => {
    const fetcher = vi.fn(async () => Response.json({ accessToken: 5 }));
    const store = createTokenStore(setup(fetcher as unknown as typeof fetch).env);
    expect(await store.getToken()).toEqual({ status: "error" });
  });

  it("uses a token another tab shared instead of refreshing", async () => {
    const fetcher = vi.fn();
    const channel: Channel = { postMessage: vi.fn(), onmessage: null };
    const store = createTokenStore(setup(fetcher as unknown as typeof fetch, channel).env);
    channel.onmessage?.({
      data: { accessToken: "shared", expiresAt: 1_000_000 + 3600_000, login: "some-owner" },
    });
    expect(await store.getToken()).toMatchObject({ accessToken: "shared" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("shares a refreshed token with other tabs", async () => {
    const fetcher = vi.fn(async () => tokenResponse("a", 1_000_000 + 3600_000));
    const channel: Channel = { postMessage: vi.fn(), onmessage: null };
    await createTokenStore(setup(fetcher as unknown as typeof fetch, channel).env).getToken();
    expect(channel.postMessage).toHaveBeenCalledWith({
      accessToken: "a",
      expiresAt: 1_000_000 + 3600_000,
      login: "some-owner",
    });
  });
});
