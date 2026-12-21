/**
 * @file The steps of choosing the content repository, without React: use the remembered one when
 * there is one (opening the app if its first download finished, and carrying that on if not), otherwise list the installed repositories and check the pick. Every failure becomes
 * the error phase rather than a thrown error.
 */

import {
  classifyRepo,
  isSetupState,
  type Classification,
  type SetupState,
} from "@/lib/content-repo/classify-repo";
import { listInstalledRepos, type RepoRef } from "@/lib/content-repo/installed-repos";
import { readFollowedRepo, rememberRepo } from "@/lib/content-repo/remembered";
import { setUpRepo } from "@/lib/content-repo/setup-repo";
import { browserGitHubClient } from "@/lib/github/browser-client";
import { isGitHubError } from "@/lib/github/errors";
import { getDatabase } from "@/lib/store/db";
import { getMeta } from "@/lib/store/meta";

import type { Phase, SetupFailure } from "./phase";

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
      await rememberRepo(getDatabase(), repo, found.branch, found.format, repo.installationUrl);
      return {
        name: "pulling",
        target: { owner: repo.owner, name: repo.name, branch: found.branch },
      };
    }
    if (isSetupState(found.state))
      return { name: "setup", repo, state: found.state, found, failure: null };
    return { name: "problem", repo, state: found.state === "mokaye" ? "malformed" : found.state };
  } catch (error) {
    return failed(error);
  }
};

/**
 * Narrows a classification to a state that can be set up.
 * @param found - What the repository held.
 * @returns Its state, or `empty` for a state setup is not offered for, which never happens in practice.
 */
const setupStateOf = (found: Classification): SetupState =>
  isSetupState(found.state) ? found.state : "empty";

/**
 * Says why setup failed, for the words the setup screen shows.
 * @param error - What was thrown.
 * @returns A missing permission, a protected branch, or any other failure.
 */
const setupFailureOf = (error: unknown): SetupFailure => {
  if (isGitHubError(error, "protected-branch")) return "protected";
  return isGitHubError(error, "forbidden") ? "forbidden" : "other";
};

/**
 * Writes the starter files into a repository, then checks it again so what is remembered is what is
 * really there.
 * @param repo - The repository to set up.
 * @param found - What the repository held when it was checked.
 * @returns `ready` once it is a Mokaye repository, or the setup screen again with why it failed.
 */
export const runSetup = async (repo: RepoRef, found: Classification): Promise<Phase> => {
  try {
    await setUpRepo(browserGitHubClient(), {
      repo,
      branch: found.branch,
      headOid: found.headOid,
      rootNames: found.rootNames,
      hasMarker: found.hasMarker,
    });
  } catch (error) {
    if (isGitHubError(error, "signed-out")) return failed(error);
    return {
      name: "setup",
      repo,
      state: setupStateOf(found),
      found,
      failure: setupFailureOf(error),
    };
  }
  return checkRepo(repo);
};

/**
 * Tells whether the owner disconnected this device, so the list of repositories is shown even when
 * there is only one.
 * @returns Whether the next start should offer a choice.
 */
const isChoosing = async (): Promise<boolean> => {
  try {
    return (await getMeta(getDatabase(), "choosing")) === true;
  } catch {
    return false;
  }
};

/**
 * Finds where the choice stands when the app opens.
 * @returns The phase, and the installed repositories when they were listed.
 */
export const findPhase = async (): Promise<{ phase: Phase; repos: RepoRef[] }> => {
  const followed = await readFollowedRepo(getDatabase());
  if (followed) {
    const { owner, name, branch } = followed;
    return {
      phase: followed.pulled
        ? { name: "ready" }
        : { name: "pulling", target: { owner, name, branch } },
      repos: [],
    };
  }
  let repos: RepoRef[];
  try {
    repos = await listInstalledRepos(browserGitHubClient());
  } catch (error) {
    return { phase: failed(error), repos: [] };
  }
  const [only] = repos;
  if (!only) return { phase: { name: "no-installation" }, repos };
  if (repos.length === 1 && !(await isChoosing())) return { phase: await checkRepo(only), repos };
  return { phase: { name: "choose", repos }, repos };
};
