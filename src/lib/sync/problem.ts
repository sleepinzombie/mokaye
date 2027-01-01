/**
 * @file Why a publish or a look for changes did not work, and what to tell the person about it. Every message says that the edits
 * are safe, because they are: a publish never changes the text on the device.
 */

import { isGitHubError, type GitHubErrorKind } from "@/lib/github/errors";

export type PublishFailure =
  | "newer"
  | "unmerged"
  | "offline"
  | "unclear"
  | "signed-out"
  | "busy"
  | "forbidden"
  | "protected"
  | "missing"
  | "failed";

const REASONS: Partial<Record<GitHubErrorKind, PublishFailure>> = {
  network: "offline",
  server: "unclear",
  graphql: "unclear",
  "signed-out": "signed-out",
  unauthorized: "signed-out",
  "rate-limited": "busy",
  forbidden: "forbidden",
  "protected-branch": "protected",
  "not-found": "missing",
};

const MESSAGES: Record<PublishFailure, string> = {
  newer: "This repository was written by a newer version of Mokaye. Reload the app to update it.",
  unmerged: "Some changes clash with newer ones on GitHub and were not published.",
  offline: "GitHub could not be reached. Try again when you are connected.",
  unclear: "GitHub did not confirm. Try again in a moment.",
  "signed-out": "Sign in again to publish and to receive changes.",
  busy: "GitHub is busy. Try again in a few minutes.",
  forbidden: "Mokaye is not allowed to use the repository. Check the app's access on GitHub.",
  protected: "The branch is protected, so GitHub refused the publish.",
  missing: "The repository or its branch could not be found. Check the app's access on GitHub.",
  failed: "Something went wrong. Try again.",
};

/**
 * Names the reason behind a thrown value.
 * @param error - What was thrown.
 * @returns The reason.
 */
export const failureOf = (error: unknown): PublishFailure =>
  (isGitHubError(error) ? REASONS[error.kind] : undefined) ?? "failed";

/**
 * Says what happened and what is safe.
 * @param failure - The reason.
 * @returns The sentences.
 */
export const publishProblem = (failure: PublishFailure): string =>
  `${MESSAGES[failure]} Your edits are safe here.`;
