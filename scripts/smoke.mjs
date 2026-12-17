/**
 * @file Requests the routes of a running copy of Mokaye without a session and checks the status,
 * the body and the security headers of each response. It is the check that a build in CI or a
 * deployment still refuses strangers, still shows only the sign-in screen's shell and still sends
 * its Content Security Policy with a nonce that is new every time.
 *
 * The expected header values are written out here on their own, not read from the app's code, so
 * a mistake in the app cannot hide behind a copy of itself.
 *
 * The run makes six requests under `/auth/`, well below the 20 a minute the production rate limit
 * allows. The refresh check posts with the app's own origin as `Origin`, so the server being
 * tested must have been started with `APP_ORIGIN` equal to the address given here.
 *
 * Run it from the repository root, against a server that is already up:
 *
 * ```sh
 * node scripts/smoke.mjs http://localhost:3000
 * node scripts/smoke.mjs https://production.example --wait 60
 * ```
 */

import { fileURLToPath } from "node:url";

/** Exit code when every check passes. */
export const EXIT_OK = 0;
/** Exit code when a check fails or the server cannot be reached. */
export const EXIT_FAILED = 1;

/** Headers every response carries, with their exact values. */
const EXACT_HEADERS = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
};

/** Features the Permissions-Policy must switch off. */
const DISABLED_FEATURES = ["microphone=()", "geolocation=()", "payment=()"];

/** Directives the Content Security Policy must contain. */
const CSP_DIRECTIVES = [
  "default-src 'self'",
  "'strict-dynamic'",
  "connect-src 'self' https://api.github.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];

/**
 * @typedef {object} Route
 * @property {string} name - What the route is, for the report.
 * @property {string} path - Path and query string to request.
 * @property {string} [method] - The HTTP method. Defaults to GET.
 * @property {number} status - The expected status.
 * @property {RegExp} [location] - What the `Location` header must match, for a redirect.
 * @property {boolean} [html] - Whether the body is a page whose scripts must carry the policy's nonce.
 * @property {boolean} [csp] - Whether the response must carry the Content Security Policy.
 * @property {boolean} [noStore] - Whether the response must not be cached.
 * @property {boolean} [noCookie] - Whether the response must set no cookie.
 * @property {Record<string, string>} [headers] - Request headers to send.
 */

/** @type {readonly Route[]} */
export const ROUTES = [
  { name: "home page", path: "/", status: 200, html: true, csp: true, noStore: true },
  { name: "settings page", path: "/settings", status: 200, html: true, csp: true, noStore: true },
  {
    name: "sign-in start",
    path: "/auth/login",
    status: 303,
    location: /^https:\/\/github\.com\/login\/oauth\/authorize\?/,
    csp: true,
    noStore: true,
  },
  { name: "callback with no code", path: "/auth/callback", status: 400, csp: true, noStore: true },
  { name: "sign-out by GET", path: "/auth/logout", status: 405, csp: true },
  { name: "refresh by GET", path: "/auth/refresh", status: 405, csp: true },
  {
    name: "refresh with no session",
    path: "/auth/refresh",
    method: "POST",
    status: 401,
    csp: true,
    noStore: true,
    noCookie: true,
  },
  { name: "web app manifest", path: "/manifest.webmanifest", status: 200, csp: true },
];

/**
 * Pulls the nonce out of a Content Security Policy.
 * @param {string} policy - The header value.
 * @returns {string | undefined} The nonce, or undefined when there is none.
 * @example
 * nonceOf("script-src 'nonce-abc='"); // "abc="
 */
export const nonceOf = (policy) => /'nonce-([^']+)'/.exec(policy)?.[1];

/**
 * Checks the headers every response must carry.
 * @param {Response} response - The response.
 * @returns {string[]} What is wrong.
 */
const checkCommonHeaders = (response) => {
  /** @type {string[]} */
  const problems = [];
  for (const [name, expected] of Object.entries(EXACT_HEADERS)) {
    const actual = response.headers.get(name);
    if (actual !== expected) {
      problems.push(`${name} is ${actual === null ? "missing" : `"${actual}"`}`);
    }
  }
  const permissions = response.headers.get("permissions-policy") ?? "";
  for (const feature of DISABLED_FEATURES) {
    if (!permissions.includes(feature)) {
      problems.push(`permissions-policy does not switch off ${feature}`);
    }
  }
  return problems;
};

/**
 * Checks the Content Security Policy of a response and, for a page, that its scripts use the nonce.
 * @param {Route} route - The route that was requested.
 * @param {Response} response - The response.
 * @param {string} body - The response body as text.
 * @returns {string[]} What is wrong.
 */
const checkPolicy = (route, response, body) => {
  const policy = response.headers.get("content-security-policy");
  if (!policy) {
    return ["content-security-policy is missing"];
  }
  const problems = CSP_DIRECTIVES.filter((directive) => !policy.includes(directive)).map(
    (directive) => `content-security-policy lacks ${directive}`,
  );
  const nonce = nonceOf(policy);
  if (!nonce) {
    problems.push("content-security-policy has no nonce");
  } else if (route.html && !body.includes(`nonce="${nonce}"`)) {
    problems.push("the page does not use the policy's nonce");
  }
  return problems;
};

/**
 * Checks one response against what its route should send.
 * @param {Route} route - The route that was requested.
 * @param {Response} response - The response, with its redirect not followed.
 * @param {string} body - The response body as text.
 * @returns {string[]} What is wrong, one message per problem. Empty when the response is fine.
 * @example
 * checkRoute(ROUTES[0], new Response("", { status: 500 }), ""); // ["status is 500, expected 200", ...]
 */
export const checkRoute = (route, response, body) => {
  /** @type {string[]} */
  const problems = [];
  if (response.status !== route.status) {
    problems.push(`status is ${response.status}, expected ${route.status}`);
  }
  if (route.location && !route.location.test(response.headers.get("location") ?? "")) {
    problems.push(`location is "${response.headers.get("location")}"`);
  }
  problems.push(...checkCommonHeaders(response));
  if (route.csp) {
    problems.push(...checkPolicy(route, response, body));
  }
  const cacheControl = response.headers.get("cache-control") ?? "";
  if (route.noStore && !cacheControl.toLowerCase().includes("no-store")) {
    problems.push(`cache-control lacks no-store: "${cacheControl}"`);
  }
  if (route.noCookie && response.headers.getSetCookie().length > 0) {
    problems.push("the response sets a cookie");
  }
  return problems;
};

/**
 * Requests every route and collects what is wrong.
 * @param {string} baseUrl - The origin to test, such as `http://localhost:3000`.
 * @param {typeof fetch} [fetchImpl] - The `fetch` to use. Defaults to the global one.
 * @returns {Promise<{ route: Route, problems: string[] }[]>} One entry per route that has
 * problems, including a nonce that an earlier response already used.
 * @example
 * const failures = await runSmoke("http://localhost:3000");
 */
export const runSmoke = async (baseUrl, fetchImpl = fetch) => {
  /** @type {{ route: Route, problems: string[] }[]} */
  const failures = [];
  /** @type {Map<string, string>} */
  const nonces = new Map();
  for (const route of ROUTES) {
    let problems;
    try {
      const origin = new URL(baseUrl).origin;
      const response = await fetchImpl(new URL(route.path, baseUrl), {
        method: route.method ?? "GET",
        redirect: "manual",
        headers: route.method === "POST" ? { origin, ...route.headers } : route.headers,
        signal: AbortSignal.timeout(15_000),
      });
      const body = await response.text();
      problems = checkRoute(route, response, body);
      const nonce = nonceOf(response.headers.get("content-security-policy") ?? "");
      if (nonce) {
        const earlier = nonces.get(nonce);
        if (earlier) {
          problems.push(`reuses the nonce of "${earlier}"`);
        }
        nonces.set(nonce, route.name);
      }
    } catch (error) {
      problems = [`request failed: ${error instanceof Error ? error.message : String(error)}`];
    }
    if (problems.length > 0) {
      failures.push({ route, problems });
    }
  }
  return failures;
};

/**
 * Waits until the server answers at all, so a server that is still starting is not reported
 * as broken.
 * @param {string} baseUrl - The origin to wait for.
 * @param {number} seconds - How long to keep trying.
 * @returns {Promise<void>} Resolves once the server answers, or when the time is up.
 */
const waitForServer = async (baseUrl, seconds) => {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    try {
      await fetch(baseUrl, { redirect: "manual", signal: AbortSignal.timeout(5000) });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
};

/**
 * Parses the command line.
 * @param {string[]} args - The arguments after the script name.
 * @returns {{ baseUrl: string, wait: number }} The origin to test and how long to wait for it.
 * @example
 * parseArgs(["http://localhost:3000", "--wait", "30"]); // { baseUrl: "http://localhost:3000", wait: 30 }
 */
export const parseArgs = (args) => {
  const usage = "Usage: node scripts/smoke.mjs <origin> [--wait <seconds>]";
  const [baseUrl, flag, seconds] = args;
  if (!baseUrl || !/^https?:\/\/[^/]+\/?$/.test(baseUrl)) {
    throw new Error(usage);
  }
  if (flag === undefined) {
    return { baseUrl, wait: 0 };
  }
  if (flag !== "--wait" || !/^\d+$/.test(seconds ?? "") || args.length > 3) {
    throw new Error(usage);
  }
  return { baseUrl, wait: Number(seconds) };
};

/**
 * Runs the smoke test and prints the result.
 * @param {string[]} [args] - The arguments after the script name. Defaults to the process's.
 * @returns {Promise<number>} {@link EXIT_OK} or {@link EXIT_FAILED}.
 * @example
 * process.exitCode = await run(["http://localhost:3000"]);
 */
export const run = async (args = process.argv.slice(2)) => {
  let options;
  try {
    options = parseArgs(args);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return EXIT_FAILED;
  }
  await waitForServer(options.baseUrl, options.wait);
  const failures = await runSmoke(options.baseUrl);
  for (const route of ROUTES) {
    const failure = failures.find((entry) => entry.route === route);
    console.log(
      `${failure ? "FAIL" : "ok  "} ${route.name} (${route.method ?? "GET"} ${route.path})`,
    );
    for (const problem of failure?.problems ?? []) {
      console.log(`       ${problem}`);
    }
  }
  return failures.length === 0 ? EXIT_OK : EXIT_FAILED;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await run();
}
