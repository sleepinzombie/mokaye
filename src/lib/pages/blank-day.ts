/**
 * @file Tells a journal day that holds nothing, so that one GitHub never had leaves no file once its text is erased.
 */

import { readFrontMatter, splitPage } from "./front-matter";
import { dayOfPath } from "./journal";

/** The details a day is given when it starts. Anything else was added by a person. */
const GIVEN = ["created", "updated"];

/**
 * Tells whether a file is a journal day with nothing written in it.
 * @param path - The file's path.
 * @param content - Its text.
 * @returns Whether its body is blank and its details are only those it started with.
 * @example
 * isBlankDay("journal/2027/2027-01-01.md", "---\ncreated: 2027-01-01T08:00:00+04:00\n---\n\n"); // true
 */
export const isBlankDay = (path: string, content: string): boolean => {
  if (dayOfPath(path) === null) return false;
  const { readable, values } = readFrontMatter(content);
  // The editor writes a line break tag for an empty paragraph.
  const text = splitPage(content)
    .body.replace(/<br\s*\/?>/g, "")
    .trim();
  return readable && text === "" && Object.keys(values).every((key) => GIVEN.includes(key));
};
