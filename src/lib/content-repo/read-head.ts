/**
 * @file Reads where the branch is now.
 */

import type { GitHubClient } from "@/lib/github/client";

/** The commit at the head of a branch: its id, tree, message and when it was made. */
export type Head = { oid: string; tree: string; message: string; date: string };

type BranchAnswer = {
  commit: {
    sha: string;
    commit: { tree: { sha: string }; message: string; committer: { date: string } };
  };
};

/**
 * Reads the head of the branch. GitHub lets a browser reuse this answer for a minute, so a fresh one is asked
 * for; an unchanged branch then does not count against the rate limit.
 * @param client - The GitHub client.
 * @param target - The repository and branch.
 * @param target.owner - The repository's owner.
 * @param target.name - The repository's name.
 * @param target.branch - The branch.
 * @returns The head.
 */
export const readHead = async (
  client: GitHubClient,
  { owner, name, branch }: { owner: string; name: string; branch: string },
): Promise<Head> => {
  const answer = await client.rest<BranchAnswer>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/branches/${encodeURIComponent(branch)}`,
    { cache: "no-cache" },
  );
  const { tree, message, committer } = answer.commit.commit;
  return { oid: answer.commit.sha, tree: tree.sha, message, date: committer.date };
};
