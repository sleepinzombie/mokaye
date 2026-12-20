/**
 * @file Writes the starter files into a repository. A repository with a commit takes them all in one
 * `createCommitOnBranch`. A repository with no commit cannot, because the Git Data API refuses it, so
 * the settings file goes in first through the Contents API, which creates the branch, and the rest
 * follow in one commit. If that second step fails, the repository holds only the marker, which the
 * next open recognises as an unfinished setup.
 */

import { toBase64 } from "@/lib/github/base64";
import type { GitHubClient } from "@/lib/github/client";

import type { RepoRef } from "./installed-repos";
import { missingStarterFiles, type StarterFile } from "./starter-files";

/** What setup needs to know about the repository it writes into. */
export type SetupTarget = {
  repo: Pick<RepoRef, "owner" | "name" | "defaultBranch">;
  /** The default branch, or `null` when the repository has no commit yet. */
  branch: string | null;
  /** The commit at the branch's head, or `null` when there is no commit yet. */
  headOid: string | null;
  rootNames: readonly string[];
  hasMarker: boolean;
};

/** What setup did: the head commit afterwards and the paths it wrote. */
export type SetupResult = { headOid: string | null; written: string[] };

const COMMIT = `mutation($input: CreateCommitOnBranchInput!) {
  createCommitOnBranch(input: $input) { commit { oid } }
}`;

const HEADLINE = "Set up Mokaye";

/**
 * Writes the first file with the Contents API, which creates the default branch.
 * @param client - The GitHub client.
 * @param repo - The repository.
 * @param file - The file to write.
 * @returns The new commit.
 */
const writeFirstFile = async (
  client: GitHubClient,
  repo: SetupTarget["repo"],
  file: StarterFile,
): Promise<string> => {
  const path = file.path.split("/").map(encodeURIComponent).join("/");
  const answer = await client.rest<{ commit: { sha: string } }>(
    `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/contents/${path}`,
    {
      method: "PUT",
      body: JSON.stringify({
        message: `${HEADLINE}: add the settings file`,
        content: toBase64(file.content),
      }),
    },
  );
  return answer.commit.sha;
};

/**
 * Sets up a repository, writing only what is missing.
 * @param client - The GitHub client.
 * @param target - The repository and what it already holds.
 * @returns The head commit afterwards and the paths written; nothing is written when nothing is missing.
 */
export const setUpRepo = async (
  client: GitHubClient,
  target: SetupTarget,
): Promise<SetupResult> => {
  const files = missingStarterFiles(target.rootNames, target.hasMarker);
  if (files.length === 0) return { headOid: target.headOid, written: [] };

  let headOid = target.headOid;
  let rest = files;
  const [first, ...others] = files;
  if (headOid === null && first !== undefined) {
    headOid = await writeFirstFile(client, target.repo, first);
    rest = others;
  }
  if (rest.length > 0) {
    const { createCommitOnBranch } = await client.graphql<{
      createCommitOnBranch: { commit: { oid: string } };
    }>(COMMIT, {
      input: {
        branch: {
          repositoryNameWithOwner: `${target.repo.owner}/${target.repo.name}`,
          branchName: target.branch ?? target.repo.defaultBranch,
        },
        message: { headline: HEADLINE },
        expectedHeadOid: headOid,
        fileChanges: {
          additions: rest.map((file) => ({ path: file.path, contents: toBase64(file.content) })),
        },
      },
    });
    headOid = createCommitOnBranch.commit.oid;
  }
  return { headOid, written: files.map((file) => file.path) };
};
