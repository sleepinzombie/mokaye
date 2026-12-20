/**
 * @file Runs the first download for the screen that shows it. Only one download of a repository runs
 * at a time, however many times a screen asks, because React may run an effect twice and a second
 * download would only repeat the first. Every asker still hears about the progress.
 */

import { pullRepository, type PullProgress, type PullTarget } from "@/lib/content-repo/pull-repo";
import { browserGitHubClient } from "@/lib/github/browser-client";
import { isGitHubError } from "@/lib/github/errors";
import { getDatabase } from "@/lib/store/db";

import type { Phase } from "./phase";

type Listener = (progress: PullProgress) => void;
type Run = {
  key: string;
  listeners: Set<Listener>;
  last: PullProgress | null;
  done: Promise<Phase>;
};

let current: Run | null = null;

/**
 * Downloads the repository and turns the outcome into the next phase.
 * @param target - The repository and branch.
 * @param run - The run to report progress through.
 * @returns `ready` when the download finished, or `pull-failed` with why it stopped.
 */
const download = async (
  target: PullTarget,
  run: Pick<Run, "listeners"> & { last: Run["last"] },
) => {
  try {
    await pullRepository(browserGitHubClient(), getDatabase(), target, (progress) => {
      run.last = progress;
      run.listeners.forEach((listener) => listener(progress));
    });
    return { name: "ready" } as const satisfies Phase;
  } catch (error) {
    return {
      name: "pull-failed",
      target,
      signedOut: isGitHubError(error, "signed-out"),
    } as const satisfies Phase;
  }
};

/**
 * Starts the download of a repository, or joins the one already running for it.
 * @param target - The repository and branch.
 * @param onProgress - Called with each progress report, and at once with the latest one if the
 * download is already under way.
 * @returns The next phase once the download ends.
 */
export const runPull = (target: PullTarget, onProgress: Listener): Promise<Phase> => {
  const key = `${target.owner}/${target.name}@${target.branch}`;
  if (current?.key !== key) {
    const run: Run = {
      key,
      listeners: new Set(),
      last: null,
      done: Promise.resolve({ name: "ready" }),
    };
    run.done = download(target, run).finally(() => {
      if (current === run) current = null;
    });
    current = run;
  }
  current.listeners.add(onProgress);
  if (current.last) onProgress(current.last);
  return current.done;
};
