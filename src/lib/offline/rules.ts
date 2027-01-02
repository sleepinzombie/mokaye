/**
 * @file What the service worker keeps for offline use, as plain functions so they can be tested without a
 * browser. Pages are kept so the app opens with no network, and so are the small files the shell needs. Anything
 * that carries the session, anything on another origin and the worker itself are never kept.
 */

/** The page shown for an address that was never opened on this device. */
export const OFFLINE_PAGE = "/offline";

/** The name of the cache that holds pages. */
export const PAGES_CACHE = "pages";

/** The name of the cache that holds icons and the manifest. */
export const SHELL_CACHE = "shell";

/** The routes fetched when the worker installs, so they open offline on a device that never visited them. */
export const WARM_ROUTES: readonly string[] = [
  "/",
  "/inbox",
  "/library",
  "/page",
  "/trash",
  "/settings",
];

// Sign-in routes carry the session cookie and redirects, and the worker's own address must be left to the browser.
const NEVER_KEPT = ["/auth", "/serwist"];

const SHELL_FILES = ["/icon", "/apple-icon", "/manifest.webmanifest"];
const SHELL_FOLDERS = ["/icons/"];

/**
 * Tells whether an address on this origin may be kept at all.
 * @param pathname - The path of the request.
 * @returns Whether it may be kept.
 * @example
 * isKeepable("/auth/refresh"); // false
 */
export const isKeepable = (pathname: string): boolean =>
  !NEVER_KEPT.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

/**
 * Gives the address a page is kept under. The part after the question mark only tells the browser which page of
 * notes to show, and the document is the same for all of them, so one kept copy opens every page.
 * @param address - The full address of the request.
 * @returns The address without its query.
 * @example
 * pageCacheKey("https://example.com/page?id=k3f9x2a7qd"); // "https://example.com/page"
 */
export const pageCacheKey = (address: string): string => {
  const { origin, pathname } = new URL(address);
  return origin + pathname;
};

/**
 * Tells whether a request is a page navigation the worker should answer from its cache when the network fails.
 * @param mode - The request's mode.
 * @param origin - The request's origin.
 * @param pathname - The request's path.
 * @param ownOrigin - The origin the worker runs on.
 * @returns Whether it is a page on this origin that may be kept.
 */
export const isCacheableNavigation = (
  mode: string,
  origin: string,
  pathname: string,
  ownOrigin: string,
): boolean => mode === "navigate" && origin === ownOrigin && isKeepable(pathname);

/**
 * Tells whether a request is for one of the small files the shell needs and the build does not list: the icons
 * and the manifest.
 * @param origin - The request's origin.
 * @param pathname - The request's path.
 * @param ownOrigin - The origin the worker runs on.
 * @returns Whether to keep it.
 */
export const isShellFile = (origin: string, pathname: string, ownOrigin: string): boolean =>
  origin === ownOrigin &&
  (SHELL_FILES.includes(pathname) || SHELL_FOLDERS.some((folder) => pathname.startsWith(folder)));
