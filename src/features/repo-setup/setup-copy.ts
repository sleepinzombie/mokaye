/**
 * @file The words of the setup screen, as data: what Mokaye is about to write, for each kind of
 * repository it can set up, and what to say when setup fails.
 */

import type { SetupState } from "@/lib/content-repo/classify-repo";

import type { SetupFailure } from "./phase";

/** What setup will do, in one sentence per state. */
export const SETUP_BODY: Record<SetupState, string> = {
  empty:
    "It is empty. Mokaye will add a settings file, a README and the Tasks and Bookmarks databases.",
  starter:
    "It holds only a README. Mokaye will add a settings file and the Tasks and Bookmarks databases, and leave your README as it is.",
  incomplete:
    "Setup was started here but not finished. Mokaye will add the files that are missing and change nothing else.",
};

/** What to tell the owner when setup did not finish. */
export const SETUP_FAILURE: Record<SetupFailure, string> = {
  forbidden:
    "GitHub did not let Mokaye write to this repository. Give the Mokaye app the Contents permission with read and write access, then try again.",
  protected:
    "The default branch is protected, so GitHub does not accept commits from the Mokaye app. In the repository's settings, under Rules or Branches, let the app bypass the rule or turn off the requirement for a pull request, then try again.",
  other:
    "Setup could not finish. Check the connection and try again; nothing already there was changed.",
};

/** What to tell the owner before setup when the app is known not to be allowed to write. */
export const READ_ONLY_WARNING =
  "The Mokaye app can only read this repository. Give it the Contents permission with read and write access on GitHub, then check again.";
