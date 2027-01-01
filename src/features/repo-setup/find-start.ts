/**
 * @file Finds where the choice of repository stands when the app opens. A device that already has its repository is
 * answered here; anything else downloads the code of the first run, which such a device never needs.
 */

import type { RepoRef } from "@/lib/content-repo/installed-repos";
import { readFollowedRepo } from "@/lib/content-repo/remembered";
import { getDatabase } from "@/lib/store/db";

import type { Phase } from "./phase";

/**
 * Finds the first phase.
 * @returns The phase, and the installed repositories when they were listed.
 */
export const findStart = async (): Promise<{ phase: Phase; repos: RepoRef[] }> => {
  if ((await readFollowedRepo(getDatabase()))?.pulled) {
    return { phase: { name: "ready" }, repos: [] };
  }
  const { findPhase } = await import("./resolve-phase");
  return findPhase();
};
