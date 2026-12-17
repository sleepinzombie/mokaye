/**
 * @file Runs once when the server starts and says in the log when GitHub sign-in is not configured.
 * It never stops the app: the parts that need no account keep working, and sign-in itself refuses
 * to proceed until every setting is present.
 */

/**
 * Logs the problems with the sign-in settings, by variable name only. It acts in the Node.js runtime only.
 */
export const register = async () => {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }
  const { readAuthConfig } = await import("@/lib/auth/config");
  const result = readAuthConfig();
  if (!result.ok) {
    console.error(`Sign-in is disabled until the settings are fixed. ${result.problems.join(" ")}`);
  }
};
