/**
 * @file The steps of choosing a content repository, as data the screens switch on.
 */

import type { RepoRef } from "@/lib/content-repo/installed-repos";
import type { RepoState } from "@/lib/content-repo/classify-repo";

/** A repository that cannot be opened, with why. */
export type Problem = Exclude<RepoState, "mokaye">;

/** Where the choice has got to. `ready` means a repository is chosen and the app can open. */
export type Phase =
  | { name: "loading" }
  | { name: "ready" }
  | { name: "no-installation" }
  | { name: "choose"; repos: RepoRef[] }
  | { name: "checking"; repo: RepoRef }
  | { name: "problem"; repo: RepoRef; state: Problem }
  | { name: "error"; signedOut: boolean };
