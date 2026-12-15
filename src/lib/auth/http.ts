/**
 * @file Small helpers for the responses the sign-in routes send: plain text and redirects that no
 * cache may keep, and a check that a request really came from this app.
 */

export const NO_STORE = "private, no-store";

/**
 * Builds a plain-text response that is never cached.
 * @param status - The HTTP status.
 * @param message - The text to show.
 * @param headers - Headers to extend, such as the ones carrying cookies.
 * @returns The response.
 */
export const textResponse = (
  status: number,
  message: string,
  headers = new Headers(),
): Response => {
  headers.set("Content-Type", "text/plain; charset=utf-8");
  headers.set("Cache-Control", NO_STORE);
  return new Response(message, { status, headers });
};

/**
 * Builds a redirect that is never cached. A 303 makes the browser follow it with a GET, even after a POST.
 * @param location - The absolute URL or path to go to.
 * @param headers - Headers to extend, such as the ones carrying cookies.
 * @returns The response.
 */
export const redirectResponse = (location: string, headers = new Headers()): Response => {
  headers.set("Location", location);
  headers.set("Cache-Control", NO_STORE);
  return new Response(null, { status: 303, headers });
};

/**
 * Tells whether a state-changing request was made by a page of this app, so another site cannot
 * sign the owner out. A browser sends `Origin` on every POST; a missing one is accepted only when
 * the browser says the request is same-origin.
 * @param request - The incoming request.
 * @param appOrigin - The configured origin of the app.
 * @returns Whether the request is from this app.
 */
export const isSameOriginRequest = (request: Request, appOrigin: string): boolean => {
  const origin = request.headers.get("origin");
  if (origin === appOrigin) {
    return true;
  }
  const fetchSite = request.headers.get("sec-fetch-site");
  return (origin === null || origin === "null") && fetchSite === "same-origin";
};
