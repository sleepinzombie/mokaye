/**
 * @file The errors the GitHub client throws. Each carries a `kind` so a screen can decide what to
 * show without reading status codes, and none of them ever holds a token or a request body.
 */

/** Why a call failed, in the terms a screen cares about. */
export type GitHubErrorKind =
  | "signed-out"
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "conflict"
  | "protected-branch"
  | "invalid"
  | "rate-limited"
  | "server"
  | "network"
  | "graphql";

/** A failed call, with the HTTP status when there was a response and the wait when rate limited. */
export type GitHubError = Error & {
  kind: GitHubErrorKind;
  status?: number;
  retryAfterMs?: number;
};

/**
 * Builds a client error.
 * @param kind - Why the call failed.
 * @param message - A short description, never including a token.
 * @param details - The HTTP status and the wait before a rate-limited call may be tried again.
 * @param details.status - The HTTP status of the response.
 * @param details.retryAfterMs - How long to wait before trying again.
 * @returns The error.
 */
export const githubError = (
  kind: GitHubErrorKind,
  message: string,
  details: { status?: number; retryAfterMs?: number } = {},
): GitHubError => Object.assign(new Error(message), { name: "GitHubError", kind, ...details });

/**
 * Tells whether a thrown value is a client error, optionally of one kind.
 * @param value - The thrown value.
 * @param kind - A kind to require.
 * @returns Whether it is a `GitHubError` (of that kind).
 */
export const isGitHubError = (value: unknown, kind?: GitHubErrorKind): value is GitHubError =>
  value instanceof Error &&
  value.name === "GitHubError" &&
  (kind === undefined || (value as GitHubError).kind === kind);

/**
 * Maps an HTTP status to the kind of error it means.
 * @param status - The status of a failed response.
 * @returns The kind.
 */
export const kindForStatus = (status: number): GitHubErrorKind => {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not-found";
  if (status === 409) return "conflict";
  if (status === 422) return "invalid";
  return status >= 500 ? "server" : "invalid";
};

const PROTECTED_BRANCH =
  /protected branch|repository rule violations|changes must be made through a pull request/i;

/**
 * Tells whether GitHub refused a write because the branch is protected by a branch protection rule or
 * a ruleset. GitHub words this differently for each, and for a ruleset GraphQL even uses the type
 * `FORBIDDEN`, which otherwise means a missing permission, so the message is read as well as the type.
 * @param message - The message in GitHub's reply.
 * @param type - The GraphQL error type, when the reply was GraphQL.
 * @returns Whether the refusal is about branch protection.
 * @example
 * isProtectedBranchReply("Repository rule violations found\n\nChanges must be made through a pull request."); // true
 * isProtectedBranchReply("Resource not accessible by integration"); // false
 */
export const isProtectedBranchReply = (message: string, type?: string): boolean =>
  type === "BRANCH_PROTECTION_RULE_VIOLATION" || PROTECTED_BRANCH.test(message);
