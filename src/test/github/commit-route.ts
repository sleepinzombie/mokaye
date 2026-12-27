/**
 * @file `createCommitOnBranch` on the simulated GitHub: the checks GitHub makes, in the order that
 * matters to the app, and the commit when they pass.
 */

import { refused, repeatedPath, json, timedOut } from "./replies";
import { addCommit, headFiles, type FakeRepository } from "./repository";

export type CommitInput = {
  branch: { repositoryNameWithOwner: string; branchName: string };
  message: { headline: string };
  expectedHeadOid: string;
  fileChanges?: {
    additions?: { path: string; contents: string }[];
    deletions?: { path: string }[];
  };
};

/** GitHub ran out of time somewhere between 1,000 and 1,500 files; more than this is not saved. */
const MAX_FILES = 1000;

/**
 * Refuses a commit whose expected head is not the head.
 * @param repo - The repository.
 * @param expected - The head the request named.
 * @param arrived - The head when the request arrived, when others could be under way.
 * @returns The reply.
 */
const stale = (repo: FakeRepository, expected: string, arrived: string | null): Response => {
  // It was the head when the request came in, so another commit landed at the same moment.
  if (arrived === expected) {
    return refused("FORBIDDEN", `is at ${repo.head} but expected ${expected}`);
  }
  if (!repo.commits.has(expected)) {
    return refused("NOT_FOUND", `No commit exists with specified expectedHeadOid '${expected}'.`);
  }
  return refused(
    "STALE_DATA",
    `Expected branch to point to "${expected}" but it did not.  Pull and try again.`,
  );
};

/**
 * Handles the mutation.
 * @param repo - The repository.
 * @param input - The mutation's input.
 * @param arrived - The head when the request arrived, or `null` for a commit that lands late.
 * @returns GitHub's reply. The commit is made only when the reply holds its id.
 */
export const createCommit = (
  repo: FakeRepository,
  input: CommitInput,
  arrived: string | null,
): Response => {
  const { additions = [], deletions = [] } = input.fileChanges ?? {};
  const paths = [...additions, ...deletions].map((change) => change.path);
  if (new Set(paths).size !== paths.length) return repeatedPath();
  const wanted = input.branch.repositoryNameWithOwner;
  if (wanted !== `${repo.owner}/${repo.name}`) {
    return refused("NOT_FOUND", `Could not resolve to a Repository with the name '${wanted}'.`);
  }
  if (input.branch.branchName !== repo.branch || repo.head === null) {
    return refused("NOT_FOUND", "Branch not found");
  }
  if (!repo.canWrite) return refused("FORBIDDEN", "Resource not accessible by integration");
  if (input.expectedHeadOid !== repo.head) return stale(repo, input.expectedHeadOid, arrived);
  const files = new Map(headFiles(repo));
  for (const { path } of deletions) {
    if (!files.delete(path)) {
      return refused(
        "NOT_FOUND",
        `A path was requested for deletion which does not exist as of commit oid \`${repo.head}\``,
      );
    }
  }
  if (paths.length > MAX_FILES) return timedOut();
  for (const { path, contents } of additions) files.set(path, Buffer.from(contents, "base64"));
  // A commit that changes nothing is still made.
  const oid = addCommit(repo, files, input.message.headline);
  return json({ data: { createCommitOnBranch: { commit: { oid } } } });
};
