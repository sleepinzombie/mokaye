/**
 * @file The made-up repository the Settings pictures show. The address, the commit and the file count
 * are invented, so the images can be attached to a public pull request.
 */

import type { RepoSummary } from "@/lib/content-repo/summary";

/** A connected repository whose copy is up to date. */
export const REPO_SUMMARY: RepoSummary = {
  owner: "example-user",
  name: "notes",
  branch: "main",
  headOid: "3f9c2ab41d0e7c5a8b6e2f1d9a4c7b0e5d3a1f28",
  formatVersion: 1,
  installationUrl: "https://github.com/settings/installations/1",
  fileCount: 214,
  unsentCount: 0,
};

/** The same repository with two files that have changes not yet sent to GitHub. */
export const UNSENT_SUMMARY: RepoSummary = { ...REPO_SUMMARY, unsentCount: 2 };
