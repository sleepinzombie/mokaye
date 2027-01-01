/**
 * @file Reads what Settings shows about the repository this device follows: which repository and
 * branch, the commit the copy was last downloaded at, how many files the device holds, and how many
 * of them have changes that were not sent to GitHub.
 */

import type { MokayeDatabase } from "@/lib/store/db";
import { countFiles } from "@/lib/store/files";
import { getMeta } from "@/lib/store/meta";

/** The followed repository and the state of its local copy. */
export type RepoSummary = {
  owner: string;
  name: string;
  branch: string | null;
  /** The commit the copy was last brought up to date with, or `null` while the first download is unfinished. */
  headOid: string | null;
  formatVersion: number | null;
  /** Where the app's installation is managed on GitHub, when it is known. */
  installationUrl: string | null;
  fileCount: number;
  /** Files with changes that were not sent to GitHub. */
  unsentCount: number;
};

/**
 * Reads the summary of the followed repository.
 * @param db - The database.
 * @returns The summary, or `null` when no repository is followed or the database cannot be read.
 */
export const readRepoSummary = async (db: MokayeDatabase): Promise<RepoSummary | null> => {
  try {
    const repo = await getMeta(db, "repo");
    if (!repo) return null;
    const [branch, headOid, formatVersion, installationUrl, fileCount, unsentCount] =
      await Promise.all([
        getMeta(db, "branch"),
        getMeta(db, "headOid"),
        getMeta(db, "formatVersion"),
        getMeta(db, "installationUrl"),
        countFiles(db),
        db.files.filter((file) => file.dirty).count(),
      ]);
    return {
      ...repo,
      branch: branch ?? null,
      headOid: headOid ?? null,
      formatVersion: formatVersion ?? null,
      installationUrl: installationUrl ?? null,
      fileCount,
      unsentCount,
    };
  } catch {
    return null;
  }
};
