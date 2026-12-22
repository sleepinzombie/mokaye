/**
 * @file The screen that offers to set up a repository Mokaye can write into: an empty one, one that
 * holds only a README, or one whose setup was started and not finished. It names the repository and
 * says what will be written before anything is, and shows why setup failed when it did.
 */

import { FolderPlus } from "lucide-react";

import { Button } from "@/components/ui/button/button";
import { ButtonLink } from "@/components/ui/button/button-link";
import { MessagePanel } from "@/components/ui/message-panel/message-panel";
import { Notice } from "@/components/ui/notice/notice";
import type { SetupFailure } from "@/features/repo-setup/phase";
import { RepoName } from "@/features/repo-setup/repo-name";
import { READ_ONLY_WARNING, SETUP_BODY, SETUP_FAILURE } from "@/features/repo-setup/setup-copy";
import { SetupSteps } from "@/features/repo-setup/setup-steps";
import type { SetupState } from "@/lib/content-repo/classify-repo";
import { INSTALLED_APPS } from "@/lib/content-repo/install-url";
import type { RepoRef } from "@/lib/content-repo/installed-repos";

/**
 * Renders the screen that offers to set up a repository.
 * @param props - The component props.
 * @param props.repo - The repository.
 * @param props.state - What is in it now, which decides what is said about setting it up.
 * @param props.failure - Why the last attempt failed, or null.
 * @param props.canChoose - Whether there is another repository to choose instead.
 * @param props.onSetUp - Called to set it up.
 * @param props.onRetry - Called to check the repository again.
 * @param props.onBack - Called to go back to the list of repositories.
 * @returns The screen.
 */
export const SetupScreen = ({
  repo,
  state,
  failure,
  canChoose,
  onSetUp,
  onRetry,
  onBack,
}: {
  repo: RepoRef;
  state: SetupState;
  failure: SetupFailure | null;
  canChoose: boolean;
  onSetUp: () => void;
  onRetry: () => void;
  onBack: () => void;
}) => (
  <MessagePanel
    icon={FolderPlus}
    title="Set up this repository for Mokaye?"
    before={<SetupSteps step="set-up" />}
    actions={
      <>
        {repo.canWrite ? (
          <Button variant="primary" onClick={onSetUp}>
            {failure ? "Try again" : "Set up this repo"}
          </Button>
        ) : (
          <>
            <ButtonLink href={repo.installationUrl ?? INSTALLED_APPS} external variant="primary">
              Manage access on GitHub
            </ButtonLink>
            <Button onClick={onRetry}>Check again</Button>
          </>
        )}
        {canChoose && <Button onClick={onBack}>Choose another repository</Button>}
      </>
    }
  >
    <RepoName repo={repo} />
    <p>{SETUP_BODY[state]}</p>
    {!repo.canWrite && <Notice tone="danger">{READ_ONLY_WARNING}</Notice>}
    {failure && repo.canWrite && <Notice tone="danger">{SETUP_FAILURE[failure]}</Notice>}
  </MessagePanel>
);
