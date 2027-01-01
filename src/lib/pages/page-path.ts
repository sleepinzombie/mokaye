/**
 * @file The path of a page. It follows the title until the page is first sent to GitHub and never changes after
 * that, so renaming a page cannot break a link to it or clash with another device's edit.
 */

/** The folder that holds the pages. */
export const PAGES_FOLDER = "pages/";

const MAX_LENGTH = 50;
const ACCENTS = /[\u0300-\u036f]/g;

/**
 * Turns a title into the readable part of a file name. Accents are dropped and letters of every script
 * are kept, so a title that is not in the Latin alphabet still gives a name that can be read.
 * @param title - The page's title.
 * @returns Lowercase words joined by hyphens, or `untitled` when the title has no letter or digit.
 * @example
 * slugify("Café: the plan!"); // "cafe-the-plan"
 */
export const slugify = (title: string): string => {
  const words = title
    .normalize("NFD")
    .replace(ACCENTS, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-");
  const short = [...words.replace(/^-+/, "")].slice(0, MAX_LENGTH).join("");
  return short.replace(/-+$/, "") || "untitled";
};

/**
 * Builds the path of a new page.
 * @param title - The page's title.
 * @param id - The page's id.
 * @returns The path, such as `pages/launch-plan--k3f9x2a7qd.md`.
 */
export const pagePath = (title: string, id: string): string =>
  `${PAGES_FOLDER}${slugify(title)}--${id}.md`;

/**
 * Tells whether a file is a page.
 * @param path - The path in the repository.
 * @returns Whether it is a Markdown file under `pages/`.
 */
export const isPagePath = (path: string): boolean =>
  path.startsWith(PAGES_FOLDER) && /\.md$/i.test(path);

/**
 * Reads the words of a file name, to name a page that has no title.
 * @param path - The path in the repository.
 * @returns The name without its folder, id and extension, with spaces for hyphens.
 * @example
 * nameFromPath("pages/launch-plan--k3f9x2a7qd.md"); // "launch plan"
 */
export const nameFromPath = (path: string): string =>
  path
    .slice(path.lastIndexOf("/") + 1)
    .replace(/\.md$/i, "")
    .replace(/--[a-z0-9]{10}$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
