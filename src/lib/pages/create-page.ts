/**
 * @file Makes the file of a new page: its path and its text, ready to be stored on the device.
 */

import { stringify } from "yaml";

import { newPageId } from "./page-id";
import { pagePath } from "./page-path";
import { pageTimestamp } from "./timestamp";

/** A page that is not stored yet. */
export type NewPage = { id: string; path: string; content: string };

/**
 * Makes a new page.
 * @param title - The title, which may be empty.
 * @param now - When the page is created.
 * @param id - The page's id; a random one unless a test gives one.
 * @returns The page's id, path and text.
 * @example
 * createPage("Launch plan").path; // "pages/launch-plan--k3f9x2a7qd.md"
 */
export const createPage = (
  title: string,
  now: Date = new Date(),
  id: string = newPageId(),
): NewPage => {
  const name = title.replace(/\s+/g, " ").trim();
  const time = pageTimestamp(now);
  const front = stringify({ id, title: name, created: time, updated: time }, { lineWidth: 0 });
  return { id, path: pagePath(name, id), content: `---\n${front}---\n\n` };
};
