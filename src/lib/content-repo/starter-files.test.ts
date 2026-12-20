/**
 * @file Tests for which starter files a repository is missing, and that the starter files are valid.
 */

import { parse } from "yaml";
import { describe, expect, it } from "vitest";

import { classifyFormat } from "@/lib/content-format/content-format";

import { missingStarterFiles } from "./starter-files";

/**
 * Lists the paths of the files a repository would be given.
 * @param rootNames - The repository's root entries.
 * @param hasMarker - Whether the marker exists.
 * @returns The paths.
 */
const paths = (rootNames: string[], hasMarker = false) =>
  missingStarterFiles(rootNames, hasMarker).map((file) => file.path);

describe("missingStarterFiles", () => {
  it("gives an empty repository everything, with the marker first", () => {
    expect(paths([])).toEqual([
      ".mokaye/workspace.yml",
      "README.md",
      "databases/tasks--t4sk5d8b2x/database.yml",
      "databases/bookmarks--b00km4rk5q/database.yml",
    ]);
  });

  it.each(["README.md", "readme.md", "README", "README.rst"])(
    "keeps an existing %s and writes no README",
    (name) => {
      expect(paths([name])).not.toContain("README.md");
      expect(paths([name])).toHaveLength(3);
    },
  );

  it("does not write a second marker for an unfinished setup", () => {
    expect(paths([".mokaye"], true)).toEqual([
      "README.md",
      "databases/tasks--t4sk5d8b2x/database.yml",
      "databases/bookmarks--b00km4rk5q/database.yml",
    ]);
  });

  it("writes nothing for a repository that already has everything", () => {
    expect(paths([".mokaye", "README.md", "databases"], true)).toEqual([]);
  });

  it("writes a marker the app itself accepts and databases that parse", () => {
    const files = missingStarterFiles([], false);
    expect(classifyFormat(files[0]?.content ?? "")).toBe("supported");
    const databases = files.filter((file) => file.path.startsWith("databases/"));
    expect(databases.map((file) => parse(file.content).title)).toEqual(["Tasks", "Bookmarks"]);
    databases.forEach((file) => {
      const { id } = parse(file.content) as { id: string };
      expect(file.path).toContain(`--${id}/`);
    });
  });
});
