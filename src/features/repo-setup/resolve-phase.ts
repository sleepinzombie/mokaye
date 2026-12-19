/**
 * @file The steps of choosing the content repository, without React: use the remembered one when
 * there is one, otherwise list the installed repositories and check the pick. Every failure becomes
 * the error phase rather than a thrown error.
 */

import { classifyRepo } from "@/lib/content-repo/classify-repo";
import { listInstalledRepos, type RepoRef } from "@/lib/content-repo/installed-repos";
import { readRememberedRepo, rememberRepo } from "@/lib/content-repo/remembered";
import { browserGitHubClient } from "@/lib/github/browser-client";
import { isGitHubError } from "@/lib/github/errors";
import { getDatabase } from "@/lib/store/db";

import type { Phase } from "./phase";

/**
 * Turns a thrown value into the error phase.
 * @param error - What was thrown.
 * @returns The phase to show.
 */
const failed = (error: unknown): Phase => ({
  name: "error",
  signedOut: isGitHubError(error, "signed-out"),
});

/**
 * Classifies a repository and remembers it when it is a Mokaye repository.
 * @param repo - The repository the owner chose, or the only one there is.
 * @returns `ready` when it can be used, otherwise the problem or the error.
 */
export const checkRepo = async (repo: RepoRef): Promise<Phase> => {
  try {
    const found = await classifyRepo(browserGitHubClient(), repo);
    if (found.state === "mokaye" && found.branch !== null && found.format !== null) {
      await rememberRepo(getDatabase(), repo, found.branch, found.format);
      return { name: "ready" };
    }
    return {
      name: "problem",
      repo,
      state: found.state === "mokaye" ? "malformed" : found.state,
    };
  } catch (error) {
    return failed(error);
  }
};

/**
 * Finds where the choice stands when the app opens.
 * @returns The phase, and the installed repositories when they were listed.
 */
export const findPhase = async (): Promise<{ phase: Phase; repos: RepoRef[] }> => {
  if (await readRememberedRepo(getDatabase())) return { phase: { name: "ready" }, repos: [] };
  let repos: RepoRef[];
  try {
    repos = await listInstalledRepos(browserGitHubClient());
  } catch (error) {
    return { phase: failed(error), repos: [] };
  }
  const [only] = repos;
  if (!only) return { phase: { name: "no-installation" }, repos };
  if (repos.length === 1) return { phase: await checkRepo(only), repos };
  return { phase: { name: "choose", repos }, repos };
};
