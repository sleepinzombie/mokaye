/**
 * @file Where to send the owner to install the GitHub App. With the app's slug it opens the app's own
 * install page; without one it opens GitHub's list of installed apps, where it can be found.
 */

/** GitHub's list of installed apps, where the app's permissions can be managed. */
export const INSTALLED_APPS = "https://github.com/settings/installations";

const SLUG = /^[a-z0-9][a-z0-9-]*$/i;

/**
 * Builds the install link.
 * @param slug - The GitHub App's slug, when it is configured.
 * @returns The URL to open.
 * @example
 * installUrl("my-app"); // "https://github.com/apps/my-app/installations/new"
 */
export const installUrl = (slug: string | undefined): string =>
  slug && SLUG.test(slug) ? `https://github.com/apps/${slug}/installations/new` : INSTALLED_APPS;
