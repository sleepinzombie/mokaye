/**
 * @file Lists the repositories the GitHub App is installed on and the signed-in user can reach, which
 * are the only repositories Mokaye can read or write. Archived repositories are left out because
 * they cannot be written to.
 */

import type { GitHubClient } from "@/lib/github/client";

/** A repository the app can use. */
export type RepoRef = {
  owner: string;
  name: string;
  defaultBranch: string;
  installationId: number;
  /** Where the installation is managed on GitHub, or `null` when GitHub gave no usable address. */
  installationUrl: string | null;
  isPrivate: boolean;
  /** Whether the installation can write file contents. It is `true` when GitHub did not say. */
  canWrite: boolean;
};

type Installation = { id: number; html_url?: unknown; permissions?: unknown };
type InstallationsPage = { installations: Installation[] };
type ReposPage = {
  repositories: {
    name: string;
    owner: { login: string };
    default_branch: string;
    private: boolean;
    archived: boolean;
  }[];
};

const PAGE_SIZE = 100;

/**
 * Accepts an installation address only when it is an https address on github.com, because it
 * becomes a link in Settings.
 * @param url - The `html_url` of an installation.
 * @returns The address, or `null` for anything else.
 * @example
 * safeInstallationUrl("https://github.com/settings/installations/1"); // the same address
 * safeInstallationUrl("https://example.com/x"); // null
 */
export const safeInstallationUrl = (url: unknown): string | null => {
  const parsed = typeof url === "string" ? URL.parse(url) : null;
  return parsed?.protocol === "https:" && parsed.hostname === "github.com" ? parsed.href : null;
};

/**
 * Tells whether an installation may write file contents. Only a permission list that does not grant
 * `write` on `contents` counts as read only, so a response without one never raises a false warning.
 * @param permissions - The `permissions` of an installation.
 * @returns `false` when the installation is known not to have Contents write access.
 * @example
 * canWriteContents({ contents: "read" }); // false
 * canWriteContents({ contents: "write" }); // true
 * canWriteContents(undefined); // true
 */
export const canWriteContents = (permissions: unknown): boolean =>
  typeof permissions !== "object" ||
  permissions === null ||
  (permissions as { contents?: unknown }).contents === "write";

/**
 * Reads every page of a list that GitHub wraps in an object.
 * @param client - The GitHub client.
 * @param path - The API path without a query.
 * @param pick - Takes one page and returns its items.
 * @returns All items.
 */
const allPages = async <Page, Item>(
  client: GitHubClient,
  path: string,
  pick: (page: Page) => Item[],
): Promise<Item[]> => {
  const items: Item[] = [];
  for (let page = 1; ; page += 1) {
    const found = pick(await client.rest<Page>(`${path}?per_page=${PAGE_SIZE}&page=${page}`));
    items.push(...found);
    if (found.length < PAGE_SIZE) return items;
  }
};

/**
 * Lists the repositories the app is installed on, sorted by name.
 * @param client - The GitHub client.
 * @returns The repositories, empty when the app is installed nowhere.
 */
export const listInstalledRepos = async (client: GitHubClient): Promise<RepoRef[]> => {
  const installations = await allPages<InstallationsPage, Installation>(
    client,
    "/user/installations",
    (page) => page.installations,
  );
  const lists = await Promise.all(
    installations.map(async ({ id, html_url: htmlUrl, permissions }) =>
      (
        await allPages<ReposPage, ReposPage["repositories"][number]>(
          client,
          `/user/installations/${id}/repositories`,
          (page) => page.repositories,
        )
      )
        .filter((repo) => !repo.archived)
        .map((repo): RepoRef => ({
          owner: repo.owner.login,
          name: repo.name,
          defaultBranch: repo.default_branch,
          installationId: id,
          installationUrl: safeInstallationUrl(htmlUrl),
          isPrivate: repo.private,
          canWrite: canWriteContents(permissions),
        })),
    ),
  );
  const unique = new Map(
    lists.flat().map((repo) => [`${repo.owner}/${repo.name}`.toLowerCase(), repo]),
  );
  return [...unique.values()].sort((a, b) =>
    `${a.owner}/${a.name}`.localeCompare(`${b.owner}/${b.name}`),
  );
};
