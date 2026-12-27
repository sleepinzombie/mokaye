/**
 * @file Sends one commit to GitHub.
 */

import { toBase64 } from "@/lib/github/base64";
import type { GitHubClient } from "@/lib/github/client";
import { isPagePath } from "@/lib/pages/page-path";

import type { Change } from "./changes";

/** Where to commit. */
export type Target = { owner: string; name: string; branch: string };

const MUTATION = `mutation($input: CreateCommitOnBranchInput!) {
  createCommitOnBranch(input: $input) { commit { oid } }
}`;

/**
 * Writes the commit message.
 * @param changes - What the commit holds.
 * @returns A headline such as `Update 2 pages`.
 */
const headline = (changes: readonly Change[]): string => {
  const noun = changes.every((change) => isPagePath(change.path)) ? "page" : "file";
  return `Update ${changes.length} ${noun}${changes.length === 1 ? "" : "s"}`;
};

/**
 * Commits changes on top of the head the device has seen. GitHub refuses when the branch is elsewhere, so
 * nothing the device has not seen is ever overwritten.
 * @param client - The GitHub client.
 * @param target - The repository and branch.
 * @param expected - The commit the branch must be at.
 * @param changes - What to write and delete.
 * @returns The new commit.
 */
export const commitChanges = async (
  client: GitHubClient,
  target: Target,
  expected: string,
  changes: readonly Change[],
): Promise<string> => {
  const { createCommitOnBranch } = await client.graphql<{
    createCommitOnBranch: { commit: { oid: string } };
  }>(MUTATION, {
    input: {
      branch: {
        repositoryNameWithOwner: `${target.owner}/${target.name}`,
        branchName: target.branch,
      },
      message: { headline: headline(changes) },
      expectedHeadOid: expected,
      fileChanges: {
        additions: changes.flatMap(({ path, content }) =>
          content === null ? [] : [{ path, contents: toBase64(content) }],
        ),
        deletions: changes.flatMap(({ path, content }) => (content === null ? [{ path }] : [])),
      },
    },
  });
  return createCommitOnBranch.commit.oid;
};
