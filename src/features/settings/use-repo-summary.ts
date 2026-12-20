/**
 * @file Reads the summary of the repository this device follows, once, when Settings opens.
 */

"use client";

import { useEffect, useState } from "react";

import { readRepoSummary, type RepoSummary } from "@/lib/content-repo/summary";
import { getDatabase } from "@/lib/store/db";

/** The summary, and whether it has been read yet. */
export type RepoSummaryState = { summary: RepoSummary | null; loaded: boolean };

/**
 * Reads the followed repository's summary from the local database.
 * @returns The summary, which is `null` when no repository is followed, and whether it was read.
 */
export const useRepoSummary = (): RepoSummaryState => {
  const [state, setState] = useState<RepoSummaryState>({ summary: null, loaded: false });

  useEffect(() => {
    let active = true;
    void readRepoSummary(getDatabase()).then((summary) => {
      if (active) setState({ summary, loaded: true });
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
};
