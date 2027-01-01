/**
 * @file The state of choosing the content repository, for the screen that shows it. A repository
 * already remembered on this device opens the app at once with no network. Otherwise the installed
 * repositories are listed, the only one is picked automatically and the pick is checked.
 */

"use client";

import { useCallback, useEffect, useState } from "react";

import type { Classification } from "@/lib/content-repo/classify-repo";
import type { RepoRef } from "@/lib/content-repo/installed-repos";
import type { PullProgress } from "@/lib/content-repo/pull-repo";

import { findStart } from "./find-start";
import type { Phase } from "./phase";

/**
 * Runs the choice of the content repository and its first download.
 * @returns The current phase, how far the download has got, `pick` to check a repository, `setUp`
 * to write the starter files, `back` to return to the list, `retry` to start again (a stopped
 * download carries on from what arrived), and whether there is more than one repository to choose from.
 */
export const useContentRepo = () => {
  const [phase, setPhase] = useState<Phase>({ name: "loading" });
  const [repos, setRepos] = useState<RepoRef[]>([]);
  const [progress, setProgress] = useState<PullProgress | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void findStart().then((found) => {
      if (!active) return;
      setRepos(found.repos);
      setPhase(found.phase);
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(() => {
    if (phase.name !== "pulling") return;
    let active = true;
    void import("./run-pull")
      .then(({ runPull }) =>
        runPull(phase.target, (next) => {
          if (active) setProgress(next);
        }),
      )
      .then((next) => {
        if (!active) return;
        setProgress(null);
        setPhase(next);
      });
    return () => {
      active = false;
    };
  }, [phase]);

  const pick = useCallback(async (repo: RepoRef) => {
    setPhase({ name: "checking", repo });
    const { checkRepo } = await import("./resolve-phase");
    setPhase(await checkRepo(repo));
  }, []);
  const setUp = useCallback(async (repo: RepoRef, found: Classification) => {
    setPhase({ name: "setting-up", repo });
    const { runSetup } = await import("./resolve-phase");
    setPhase(await runSetup(repo, found));
  }, []);
  const back = useCallback(() => setPhase({ name: "choose", repos }), [repos]);
  const retry = useCallback(() => {
    setPhase({ name: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  return { phase, progress, pick, setUp, back, retry, canChoose: repos.length > 1 };
};
