/**
 * @file A small typed client for the GitHub API, for use in the browser with the signed-in user's
 * token. Every failure becomes a `GitHubError`, and a GraphQL error that arrives with a 200 is thrown
 * too, so a caller cannot mistake a partial answer for a whole one.
 */

import { githubError, isProtectedBranchReply, kindForStatus, type GitHubErrorKind } from "./errors";
import { createSender, type GitHubClientOptions } from "./request";

export type { GitHubClientOptions } from "./request";

/**
 * Reads GitHub's message from a failed response.
 * @param response - The failed response.
 * @returns The error to throw.
 */
const failure = async (response: Response) => {
  const body: unknown = await response.json().catch(() => null);
  const message = (body as { message?: unknown } | null)?.message;
  const text = typeof message === "string" ? message : `GitHub answered ${response.status}.`;
  const refusal = [403, 409, 422].includes(response.status) && isProtectedBranchReply(text);
  return githubError(refusal ? "protected-branch" : kindForStatus(response.status), text, {
    status: response.status,
  });
};

const GRAPHQL_KINDS: Record<string, GitHubErrorKind> = {
  NOT_FOUND: "not-found",
  FORBIDDEN: "forbidden",
  RATE_LIMITED: "rate-limited",
};

/**
 * Creates a client.
 * @param options - How to get a token and, for tests, the clock and `fetch`.
 * @returns `rest` for REST calls and `graphql` for GraphQL queries and mutations.
 */
export const createGitHubClient = (options: GitHubClientOptions) => {
  const send = createSender(options);

  /**
   * Makes a REST call.
   * @param path - The API path, such as `/repos/owner/name`.
   * @param init - Method, body and so on; a body must already be a JSON string.
   * @returns The parsed JSON body, or `undefined` for a 204.
   */
  const rest = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const response = await send(path, init);
    if (!response.ok) throw await failure(response);
    return (response.status === 204 ? undefined : await response.json()) as T;
  };

  /**
   * Runs a GraphQL query or mutation.
   * @param query - The GraphQL document.
   * @param variables - Its variables.
   * @returns The `data` of the answer. Any error in the answer is thrown, even beside partial data.
   */
  const graphql = async <T>(query: string, variables: Record<string, unknown> = {}): Promise<T> => {
    const response = await send("/graphql", {
      method: "POST",
      body: JSON.stringify({ query, variables }),
    });
    if (!response.ok) throw await failure(response);
    const body = (await response.json()) as {
      data?: T;
      errors?: { type?: string; message?: string }[];
    };
    const [first] = body.errors ?? [];
    if (first) {
      const text = first.message ?? "GitHub reported an error.";
      const kind = isProtectedBranchReply(text, first.type)
        ? "protected-branch"
        : (GRAPHQL_KINDS[first.type ?? ""] ?? "graphql");
      throw githubError(kind, text);
    }
    return body.data as T;
  };

  return { rest, graphql };
};

/** The client `createGitHubClient` returns, for code that only needs to be handed one. */
export type GitHubClient = ReturnType<typeof createGitHubClient>;
