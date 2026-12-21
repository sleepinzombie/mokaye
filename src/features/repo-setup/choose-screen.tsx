/**
 * @file The screen that lists the repositories the app is installed on when there is more than one,
 * so the owner can pick the one that holds the notes.
 */

import { FolderGit2 } from "lucide-react";

import { SECONDARY_ACTION } from "@/features/repo-setup/action-classes";
import { CreateRepoLink } from "@/features/repo-setup/create-repo-link";
import { ScreenFrame } from "@/features/repo-setup/screen-frame";
import type { RepoRef } from "@/lib/content-repo/installed-repos";

/**
 * Renders the list of repositories.
 * @param props - The component props.
 * @param props.repos - The repositories to choose from.
 * @param props.onPick - Called with the repository the owner chooses.
 * @returns The screen.
 */
export const ChooseScreen = ({
  repos,
  onPick,
}: {
  repos: RepoRef[];
  onPick: (repo: RepoRef) => void;
}) => (
  <ScreenFrame icon={FolderGit2} title="Choose the repository for your notes">
    <ul className="flex w-full flex-col gap-2">
      {repos.map((repo) => (
        <li key={`${repo.owner}/${repo.name}`}>
          <button
            type="button"
            className={`${SECONDARY_ACTION} w-full justify-between gap-3`}
            onClick={() => onPick(repo)}
          >
            <span className="truncate font-mono text-[14px]">
              {repo.owner}/{repo.name}
            </span>
            <span className="text-muted-foreground text-[13px]">
              {repo.isPrivate ? "Private" : "Public"}
            </span>
          </button>
        </li>
      ))}
    </ul>
    <CreateRepoLink next="give the app access to it and reload this page" />
  </ScreenFrame>
);
