/**
 * @file What each repository problem looks like to the owner, as data, so one screen can show them
 * all. A repository is refused rather than changed in each of these cases.
 */

import { FileQuestionMark, FolderX, TriangleAlert, type LucideIcon } from "lucide-react";

import type { Problem } from "./phase";

/** The words and icon for one problem. */
export type ProblemCopy = { icon: LucideIcon; title: string; body: string };

export const PROBLEM_COPY: Record<Problem, ProblemCopy> = {
  empty: {
    icon: FolderX,
    title: "This repository is empty",
    body: "It has no files yet, so there are no notes to open.",
  },
  newer: {
    icon: TriangleAlert,
    title: "Update Mokaye to open this repository",
    body: "It was written by a newer version of Mokaye than this one. Update the app, then check again. Nothing has been changed.",
  },
  foreign: {
    icon: FileQuestionMark,
    title: "This is not a Mokaye repository",
    body: "It has files but no .mokaye/workspace.yml, so Mokaye leaves it alone rather than mixing its folders into something else. Nothing has been changed.",
  },
  malformed: {
    icon: TriangleAlert,
    title: "Mokaye cannot read this repository's settings",
    body: "The file .mokaye/workspace.yml exists but has no usable format version. Mokaye will not write into it until that file is fixed. Nothing has been changed.",
  },
};
