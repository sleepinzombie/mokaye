/**
 * @file The addresses of the page list and of a page, and how to move between them. Both are drawn by the same
 * screen from the local copy, so moving only changes the address: nothing is asked of the server, and it
 * works offline. A page's address holds its id and never its title, because the host sees addresses.
 */

/** The address of the page list. */
export const LIST_ADDRESS = "/library";

const PAGE_ROUTE = "/page";

/** The address of today's journal. */
export const TODAY_ADDRESS = "/";

/**
 * Builds the address of another day's journal than today's.
 * @param day - The day, such as `2027-01-31`.
 * @returns The address.
 */
export const dayAddress = (day: string): string => `${TODAY_ADDRESS}?date=${day}`;

/** The address of the Inbox. */
export const INBOX_ADDRESS = "/inbox";

/**
 * Builds the address of a note of the Inbox.
 * @param id - The note's id.
 * @returns The address, such as `/inbox?id=k3f9x2a7qd`.
 */
export const noteAddress = (id: string): string => `${INBOX_ADDRESS}?id=${encodeURIComponent(id)}`;

/** The address of the Trash. */
export const TRASH_ADDRESS = "/trash";

/**
 * Builds the address of a page.
 * @param id - The page's id.
 * @returns The address, such as `/page?id=k3f9x2a7qd`.
 */
export const pageAddress = (id: string): string => `${PAGE_ROUTE}?id=${encodeURIComponent(id)}`;

/**
 * Tells whether an address is drawn by the pages screen.
 * @param pathname - The path of the address, without its query.
 * @returns Whether it is the page list, a page, today's journal, the Inbox or the Trash.
 */
export const isPagesAddress = (pathname: string): boolean =>
  [LIST_ADDRESS, PAGE_ROUTE, TODAY_ADDRESS, TRASH_ADDRESS, INBOX_ADDRESS].includes(pathname);

/**
 * Moves to another address of the pages screen, as a new entry in the browser's history.
 * @param address - The address of the list or of a page.
 */
export const goTo = (address: string): void => {
  window.history.pushState(null, "", address);
};

/** The parts of a click that say whether the browser should handle it. */
type Click = Pick<MouseEvent, "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "button">;

/**
 * Tells whether a click on a link is a plain one, not one that opens a new tab or window or downloads.
 * @param click - The click.
 * @returns Whether the app may handle it.
 */
export const isPlainClick = (click: Click): boolean =>
  click.button === 0 && !click.metaKey && !click.ctrlKey && !click.shiftKey && !click.altKey;
