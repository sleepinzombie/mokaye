/**
 * @file Where the notes of the Inbox are kept. It is apart from what reads them, so that counting them on every screen
 * needs nothing else.
 */

/** The folder that holds the notes. */
export const INBOX_FOLDER = "inbox/";

/**
 * Tells whether a file is a note of the Inbox.
 * @param path - The path in the repository.
 * @returns Whether it is a Markdown file under `inbox/`.
 */
export const isInboxPath = (path: string): boolean =>
  path.startsWith(INBOX_FOLDER) && /\.md$/i.test(path);
