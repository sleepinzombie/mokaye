/**
 * @file The state of choosing the content repository, for the screen that shows it. A repository
 * already remembered on this device opens the app at once with no network. Otherwise the installed
 * repositories are listed, the only one is picked automatically and the pick is checked.
 */

"use client";

import { useCallback, useEffect, useState } from "react";

import type { Classification } from "@/lib/content-repo/classify-repo";
import type { RepoRef } from "@/lib/content-repo/installed-repos";

import type { Phase } from "./phase";
import { checkRepo, findPhase, runSetup } from "./resolve-phase";

/**
 * Runs the choice of the content repository.
 * @returns The current phase, `pick` to check a repository, `setUp` to write the starter files, `back` to return to the list, `retry`
 * to start again, and whether there is more than one repository to choose from.
 */
export const useContentRepo = () => {
  const [phase, setPhase] = useState<Phase>({ name: "loading" });
  const [repos, setRepos] = useState<RepoRef[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void findPhase().then((found) => {
      if (!active) return;
      setRepos(found.repos);
      setPhase(found.phase);
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  const pick = useCallback(async (repo: RepoRef) => {
    setPhase({ name: "checking", repo });
    setPhase(await checkRepo(repo));
  }, []);
  const setUp = useCallback(async (repo: RepoRef, found: Classification) => {
    setPhase({ name: "setting-up", repo });
    setPhase(await runSetup(repo, found));
  }, []);
  const back = useCallback(() => setPhase({ name: "choose", repos }), [repos]);
  const retry = useCallback(() => {
    setPhase({ name: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  return { phase, pick, setUp, back, retry, canChoose: repos.length > 1 };
};
