/**
 * @file Reads GitHub's rate limit signals from a response. A limited call is a 429, or a 403 that
 * carries a `retry-after` (a secondary limit) or reports no requests remaining.
 */

/**
 * Works out how long to wait before a limited call may be tried again.
 * @param response - The response to a call.
 * @param now - The current time in milliseconds.
 * @returns The wait in milliseconds, or `null` when the response is not a rate limit.
 * @example
 * rateLimitWait(new Response(null, { status: 429, headers: { "retry-after": "2" } }), 0); // 2000
 */
export const rateLimitWait = (response: Response, now: number): number | null => {
  if (response.status !== 429 && response.status !== 403) return null;
  const retryAfter = Number(response.headers.get("retry-after"));
  if (retryAfter > 0) return retryAfter * 1000;
  const reset = Number(response.headers.get("x-ratelimit-reset"));
  const exhausted = response.headers.get("x-ratelimit-remaining") === "0";
  if (exhausted && reset > 0) return Math.max(reset * 1000 - now, 0);
  return response.status === 429 ? 1000 : null;
};
