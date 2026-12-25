/**
 * @file Works out which starter files a repository still needs. Setup never changes a file that is
 * already there: an existing README of any kind is kept, and a repository that already has its marker
 * (an unfinished setup) is not given a second one.
 */

import { CURRENT_FORMAT, WORKSPACE_PATH } from "@/lib/content-format/content-format";

import {
  BOOKMARKS_DATABASE,
  BOOKMARKS_DATABASE_PATH,
  README,
  TASKS_DATABASE,
  TASKS_DATABASE_PATH,
} from "./starter-content";

/** A file to write, by path in the repository. */
export type StarterFile = { path: string; content: string };

// Any root file named README, whatever its extension, counts as the owner's own.
const README_NAME = /^readme(\..*)?$/i;

/**
 * Tells whether a root entry is a README of any kind.
 * @param name - The name of a file or folder at the repository's root.
 * @returns Whether it is a README.
 */
export const isReadme = (name: string): boolean => README_NAME.test(name);

/**
 * Lists the starter files a repository is missing. The marker comes first, because the first file
 * written is the one that makes an interrupted setup recognisable.
 * @param rootNames - The names of the files and folders at the repository's root.
 * @param hasMarker - Whether `.mokaye/workspace.yml` already exists.
 * @returns The files to write, possibly none.
 * @example
 * missingStarterFiles(["README.md"], false).map((file) => file.path);
 * // [".mokaye/workspace.yml", "databases/tasks--t4sk5d8b2x/database.yml", ...]
 */
export const missingStarterFiles = (
  rootNames: readonly string[],
  hasMarker: boolean,
): StarterFile[] => [
  ...(hasMarker ? [] : [{ path: WORKSPACE_PATH, content: `format: ${CURRENT_FORMAT}\n` }]),
  ...(rootNames.some(isReadme) ? [] : [{ path: "README.md", content: README }]),
  ...(rootNames.includes("databases")
    ? []
    : [
        { path: TASKS_DATABASE_PATH, content: TASKS_DATABASE },
        { path: BOOKMARKS_DATABASE_PATH, content: BOOKMARKS_DATABASE },
      ]),
];
