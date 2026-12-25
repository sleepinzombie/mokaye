/**
 * @file The screen that lists the repositories the app is installed on when there is more than one,
 * so the owner can pick the one that holds the notes.
 */

import { ChevronRight, FolderGit2 } from "lucide-react";

import { Button } from "@/components/ui/button/button";
import { Chip } from "@/components/ui/chip/chip";
import { MessagePanel } from "@/components/ui/message-panel/message-panel";
import { CreateRepoLink } from "@/features/repo-setup/create-repo-link";
import { SetupSteps } from "@/features/repo-setup/setup-steps";
import type { RepoRef } from "@/lib/content-repo/installed-repos";

/**
 * Renders the list of repositories the app can use, to pick one.
 * @param props - The component props.
 * @param props.repos - The repositories the app has been installed on.
 * @param props.onPick - Called with the repository that was chosen.
 * @returns The screen.
 */
export const ChooseScreen = ({
  repos,
  onPick,
}: {
  repos: RepoRef[];
  onPick: (repo: RepoRef) => void;
}) => (
  <MessagePanel
    icon={FolderGit2}
    title="Choose the repository for your notes"
    before={<SetupSteps step="choose" />}
    actions={<CreateRepoLink next="give the app access to it and reload this page" />}
  >
    <ul className="flex w-full flex-col gap-2">
      {repos.map((repo) => (
        <li key={`${repo.owner}/${repo.name}`}>
          <Button align="between" onClick={() => onPick(repo)}>
            <span className="truncate font-mono text-[14px]">
              {repo.owner}/{repo.name}
            </span>
            <span className="flex items-center gap-2">
              <Chip>{repo.isPrivate ? "Private" : "Public"}</Chip>
              <ChevronRight aria-hidden size={16} strokeWidth={1.75} />
            </span>
          </Button>
        </li>
      ))}
    </ul>
  </MessagePanel>
);
