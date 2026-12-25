/**
 * @file The steps of choosing a content repository, as data the screens switch on.
 */

import type { Classification, RepoState, SetupState } from "@/lib/content-repo/classify-repo";
import type { RepoRef } from "@/lib/content-repo/installed-repos";
import type { PullTarget } from "@/lib/content-repo/pull-repo";

/** A repository that is refused, with why. */
export type Problem = Exclude<RepoState, "mokaye" | SetupState>;

/** Why setup did not finish: the app may not write to the repository, its branch may be protected, or something else went wrong. */
export type SetupFailure = "forbidden" | "protected" | "other";

/** Where the choice has got to. `ready` means a repository is chosen and its first download has finished, so the app can open. */
export type Phase =
  | { name: "loading" }
  | { name: "ready" }
  | { name: "no-installation" }
  | { name: "choose"; repos: RepoRef[] }
  | { name: "checking"; repo: RepoRef }
  | {
      name: "setup";
      repo: RepoRef;
      state: SetupState;
      found: Classification;
      failure: SetupFailure | null;
    }
  | { name: "setting-up"; repo: RepoRef }
  | { name: "pulling"; target: PullTarget }
  | { name: "pull-failed"; target: PullTarget; signedOut: boolean }
  | { name: "problem"; repo: RepoRef; state: Problem }
  | { name: "error"; signedOut: boolean };
