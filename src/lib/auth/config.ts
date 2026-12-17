/**
 * @file The settings GitHub sign-in needs, read from environment variables. Every setting is
 * required and nothing has a default: when one is missing or malformed the result says which, and
 * no sign-in can proceed. In particular a missing owner login never means that any account may
 * sign in. Messages name the variables and never repeat their values.
 */

/** The validated sign-in settings. */
export type AuthConfig = {
  clientId: string;
  clientSecret: string;
  sessionSecret: string;
  ownerLogin: string;
  appOrigin: string;
};

/** The outcome of reading the settings: all of them, or the list of what is wrong. */
export type AuthConfigResult = { ok: true; config: AuthConfig } | { ok: false; problems: string[] };

/** The environment, as `process.env` provides it. */
export type Env = Readonly<Record<string, string | undefined>>;

export const MIN_SESSION_SECRET_LENGTH = 32;

// GitHub logins are 1 to 39 letters, digits or single hyphens, and never start or end with a hyphen.
const LOGIN_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

/**
 * Checks that a value is an origin the app can be served from: HTTPS, or plain HTTP on a loopback
 * host for local development, with no path, query, fragment or credentials.
 * @param raw - The value of `APP_ORIGIN`.
 * @returns The normalised origin, or `null` when the value is not an acceptable origin.
 * @example
 * parseAppOrigin("https://example.vercel.app/"); // "https://example.vercel.app"
 */
export const parseAppOrigin = (raw: string): string | null => {
  const url = URL.parse(raw);
  if (!url) {
    return null;
  }
  const isLoopback = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  const schemeAllowed = url.protocol === "https:" || (url.protocol === "http:" && isLoopback);
  const originOnly = url.pathname === "/" && !url.search && !url.hash && !url.username;
  return schemeAllowed && originOnly ? url.origin : null;
};

/**
 * Reads one variable, trimmed, treating an empty value the same as a missing one.
 * @param env - The environment to read from.
 * @param name - The variable name.
 * @returns The trimmed value, or `undefined` when it is unset or blank.
 */
const read = (env: Env, name: string): string | undefined => env[name]?.trim() || undefined;

/**
 * Reads and validates every sign-in setting, collecting all problems instead of stopping at the first.
 * @param env - The environment to read from. Defaults to the process environment.
 * @returns The settings when all are valid, otherwise the problems, each naming a variable.
 */
export const readAuthConfig = (env: Env = process.env): AuthConfigResult => {
  const problems: string[] = [];
  /**
   * Reads a required variable and records a problem when it is missing.
   * @param name - The variable name.
   * @returns The value, or an empty string after recording the problem.
   */
  const need = (name: string): string => {
    const value = read(env, name);
    if (value === undefined) {
      problems.push(`${name} is not set.`);
    }
    return value ?? "";
  };

  const clientId = need("GITHUB_APP_CLIENT_ID");
  const clientSecret = need("GITHUB_APP_CLIENT_SECRET");
  const sessionSecret = need("SESSION_SECRET");
  const ownerLogin = need("OWNER_GITHUB_LOGIN");
  const rawOrigin = need("APP_ORIGIN");

  if (sessionSecret && sessionSecret.length < MIN_SESSION_SECRET_LENGTH) {
    problems.push(`SESSION_SECRET must be at least ${MIN_SESSION_SECRET_LENGTH} characters.`);
  }
  if (ownerLogin && !LOGIN_PATTERN.test(ownerLogin)) {
    problems.push("OWNER_GITHUB_LOGIN must be a single GitHub username.");
  }
  const appOrigin = rawOrigin ? parseAppOrigin(rawOrigin) : null;
  if (rawOrigin && !appOrigin) {
    problems.push("APP_ORIGIN must be an HTTPS origin, or http://localhost, with no path.");
  }

  if (problems.length > 0 || !appOrigin) {
    return { ok: false, problems };
  }
  return { ok: true, config: { clientId, clientSecret, sessionSecret, ownerLogin, appOrigin } };
};

/**
 * Returns the sign-in settings, or throws so that the caller refuses to sign anyone in.
 * @param env - The environment to read from. Defaults to the process environment.
 * @returns The validated settings.
 * @throws {Error} When any setting is missing or malformed.
 */
export const getAuthConfig = (env: Env = process.env): AuthConfig => {
  const result = readAuthConfig(env);
  if (!result.ok) {
    throw new Error(`Sign-in is not configured. ${result.problems.join(" ")}`);
  }
  return result.config;
};

/**
 * The URL GitHub sends the browser back to after authorisation, which must match a callback URL
 * registered on the GitHub App exactly.
 * @param config - The validated settings.
 * @returns The absolute callback URL.
 */
export const callbackUrl = (config: AuthConfig): string => `${config.appOrigin}/auth/callback`;
