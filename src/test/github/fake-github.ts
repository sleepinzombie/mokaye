/**
 * @file A GitHub that lives in memory, for testing sync. It answers the app's calls at the level of
 * `fetch`, so the real client, with its error mapping, is what the tests run. A test can make any call
 * fail, before or after it takes effect, and each client has its own browser cache, which gives back an
 * old branch head for a minute unless the call asks it not to.
 */

import { createGitHubClient, type GitHubClient } from "@/lib/github/client";

import { createCommit, type CommitInput } from "./commit-route";
import { restError, timedOut } from "./replies";
import { createRepository, type FakeRepository } from "./repository";
import { route, type Call, type CallName } from "./route";

/**
 * How a call goes wrong.
 * - `offline`: the request never reaches GitHub.
 * - `lost`: GitHub does what was asked, and the reply never arrives.
 * - `timeout`: GitHub answers 504 and does nothing.
 * - `late`: GitHub answers 504 and makes the commit afterwards, when `land` is called.
 * - A response: GitHub answers with it and does nothing.
 */
export type Failure = "offline" | "lost" | "timeout" | "late" | Response;

/** How long the browser may reuse the branch reply, as GitHub marks it. */
const CACHE_MS = 60_000;

export type FakeGitHub = {
  repo: FakeRepository;
  /** The calls that reached GitHub, in order. */
  calls: CallName[];
  failures: { call: CallName; how: Failure }[];
  /** Commits answered with a timeout that have not landed yet. */
  pending: CommitInput[];
  now: number;
};

/**
 * Creates a simulated GitHub.
 * @param files - The text of each file of the repository's first commit; none for an empty repository.
 * @returns The GitHub.
 * @example
 * const github = createFakeGitHub({ "README.md": "# Notes\n" });
 * failNext(github, "commit", "lost");
 */
export const createFakeGitHub = (files: Record<string, string> = {}): FakeGitHub => ({
  repo: createRepository(files),
  calls: [],
  failures: [],
  pending: [],
  now: 0,
});

/**
 * Makes the next call of one kind fail.
 * @param github - The GitHub.
 * @param call - The kind of call.
 * @param how - How it fails.
 */
export const failNext = (github: FakeGitHub, call: CallName, how: Failure): void => {
  github.failures.push({ call, how });
};

/**
 * Makes the commits that were answered with a timeout. One whose expected head is no longer the head
 * changes nothing, as on GitHub.
 * @param github - The GitHub.
 */
export const land = (github: FakeGitHub): void => {
  for (const input of github.pending.splice(0)) createCommit(github.repo, input, null);
};

/**
 * Carries out a call, or fails it as the test asked.
 * @param github - The GitHub.
 * @param call - The call.
 * @returns The reply.
 */
const answer = async (github: FakeGitHub, call: Call): Promise<Response> => {
  const at = github.failures.findIndex((failure) => failure.call === call.name);
  const how = at < 0 ? null : github.failures.splice(at, 1)[0]!.how;
  if (how === "offline") throw new TypeError("Failed to fetch");
  github.calls.push(call.name);
  if (how === "timeout") return timedOut();
  if (how === "late") {
    if (call.commit) github.pending.push(call.commit);
    return timedOut();
  }
  if (how instanceof Response) return how;
  const arrived = github.repo.head;
  // Requests sent together all arrive before any of them takes effect.
  await new Promise((done) => setTimeout(done, 0));
  const response = call.commit
    ? createCommit(github.repo, call.commit, arrived)
    : route(github.repo, call);
  if (how === "lost") throw new TypeError("Failed to fetch");
  return response ?? restError(404, "Not Found");
};

/**
 * Creates the `fetch` of one browser.
 * @param github - The GitHub.
 * @returns A `fetch` with its own cache of branch replies.
 */
export const browserFetch = (github: FakeGitHub): typeof fetch => {
  const cache = new Map<string, { at: number; response: Response }>();

  /**
   * Sends a request.
   * @param input - The address.
   * @param init - The request's options.
   * @returns The reply, which for a branch may be one this browser kept.
   */
  const send = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(String(input));
    const fresh = init.cache === "no-cache" || init.cache === "no-store";
    const kept = cache.get(url.href);
    if (kept && !fresh && github.now - kept.at < CACHE_MS) return kept.response.clone();
    const body = typeof init.body === "string" ? init.body : "";
    const parsed = url.pathname === "/graphql" ? JSON.parse(body) : null;
    const commit = parsed?.variables?.input as CommitInput | undefined;
    const blobs = parsed && "o0" in parsed.variables;
    const name: CallName = commit
      ? "commit"
      : parsed
        ? blobs
          ? "blobs"
          : parsed.variables && "e0" in parsed.variables
            ? "history"
            : "classify"
        : ((/\/(branches|commits|trees|blobs|contents|repositories)(?=\/|$)/.exec(
            url.pathname,
          )?.[1] as CallName | undefined) ?? "installations");
    const call = { name, url, body, commit, variables: parsed?.variables };
    const response = await answer(github, call);
    if (name === "branches" && response.ok) {
      cache.set(url.href, { at: github.now, response: response.clone() });
    }
    return response;
  };
  return send;
};

/**
 * Creates the app's GitHub client for one browser, signed in.
 * @param github - The GitHub.
 * @returns The client.
 */
export const clientFor = (github: FakeGitHub): GitHubClient => {
  const token = { status: "signed-in" as const, accessToken: "made-up", login: "example-user" };
  /**
   * Gives the token.
   * @returns A signed-in result.
   */
  const getToken = () => Promise.resolve({ ...token, expiresAt: Number.MAX_SAFE_INTEGER });
  /**
   * Forgets nothing, because the token never expires.
   */
  const invalidate = (): void => {};
  return createGitHubClient({ getToken, invalidate, fetch: browserFetch(github) });
};
