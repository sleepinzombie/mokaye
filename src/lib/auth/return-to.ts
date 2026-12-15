/**
 * @file Decides where the browser goes after signing in. Only a path on this app is accepted, so
 * the sign-in link cannot be used to send the owner to another site.
 */

export const DEFAULT_RETURN_TO = "/";

const MAX_LENGTH = 2048;

// Parsing against a base that can never be a real host shows whether a value stays on this app.
const PARSE_BASE = "https://app.invalid";

/**
 * Reduces a requested return path to a safe local path, or the default.
 * @param value - The `returnTo` value from the sign-in link.
 * @returns A path with its query and fragment, never an absolute URL and never a sign-in route.
 * @example
 * safeReturnTo("https://evil.example"); // "/"
 */
export const safeReturnTo = (value: string | null | undefined): string => {
  if (
    !value ||
    value.length > MAX_LENGTH ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\s\p{Cc}]/u.test(value)
  ) {
    return DEFAULT_RETURN_TO;
  }
  const url = URL.parse(value, PARSE_BASE);
  if (
    !url ||
    url.origin !== PARSE_BASE ||
    url.pathname === "/auth" ||
    url.pathname.startsWith("/auth/")
  ) {
    return DEFAULT_RETURN_TO;
  }
  return `${url.pathname}${url.search}${url.hash}`;
};
