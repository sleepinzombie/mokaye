/**
 * @file The owner check. The configured owner login is turned into a numeric account ID by asking
 * GitHub, and a sign-in is accepted only when the account that signed in has that ID. A login can
 * be renamed and later claimed by someone else, an ID cannot, so the ID is what decides. When
 * GitHub cannot say who the owner is, nobody is let in.
 */

import type { AuthConfig } from "./config";
import { fetchUser, type GitHubUser } from "./github";

/**
 * Tells whether the account that just signed in is the configured owner.
 * @param config - The validated settings.
 * @param accessToken - The access token of the account that signed in.
 * @param user - The account that signed in.
 * @returns Whether the account is the owner. False when the owner's ID cannot be determined.
 */
export const isOwner = async (
  config: AuthConfig,
  accessToken: string,
  user: GitHubUser,
): Promise<boolean> => {
  if (user.login.toLowerCase() !== config.ownerLogin.toLowerCase()) {
    return false;
  }
  const owner = await fetchUser(accessToken, config.ownerLogin);
  return owner !== null && owner.id === user.id;
};
