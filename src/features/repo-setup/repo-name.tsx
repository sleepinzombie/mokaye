/**
 * @file The name of a repository, as owner and name in a quiet pill, for the setup screens that are
 * about one repository.
 */

import type { RepoRef } from "@/lib/content-repo/installed-repos";

/**
 * Renders a repository's name.
 * @param props - The component props.
 * @param props.repo - The repository, or anything with an owner and a name.
 * @returns The pill.
 */
export const RepoName = ({ repo }: { repo: Pick<RepoRef, "owner" | "name"> }) => (
  <p className="bg-muted text-foreground max-w-full truncate rounded-full px-3 py-1 font-mono text-[13px]">
    {repo.owner}/{repo.name}
  </p>
);
