/**
 * @file The made-up content the screenshots show. Nothing here comes from a real account or
 * repository: the login, the repositories and their owners are invented, so the images can be
 * attached to a public pull request.
 */

import type { RepoRef } from "@/lib/content-repo/installed-repos";

/** The signed-in user the shell shows. */
export const LOGIN = "example-user";

/** The repositories the app is installed on, as the choice screen lists them. */
export const REPOS: readonly RepoRef[] = [
  {
    owner: "example-user",
    name: "notes",
    defaultBranch: "main",
    installationId: 1,
    installationUrl: "https://github.com/settings/installations/1",
    isPrivate: true,
    canWrite: true,
  },
  {
    owner: "example-user",
    name: "journal",
    defaultBranch: "main",
    installationId: 1,
    installationUrl: "https://github.com/settings/installations/1",
    isPrivate: true,
    canWrite: true,
  },
  {
    owner: "example-org",
    name: "team-handbook",
    defaultBranch: "main",
    installationId: 2,
    installationUrl: "https://github.com/organizations/example-org/settings/installations/2",
    isPrivate: false,
    canWrite: true,
  },
];

/** The repository the download screens show, with the branch it follows. */
export const PULL_TARGET = { owner: "example-user", name: "notes", branch: "main" };
