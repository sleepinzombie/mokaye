/**
 * @file The screen that offers to set up a repository Mokaye can write into: an empty one, one that
 * holds only a README, or one whose setup was started and not finished. It names the repository and
 * says what will be written before anything is, and shows why setup failed when it did.
 */

import { FolderPlus } from "lucide-react";

import { Button } from "@/components/ui/button/button";
import { ButtonLink } from "@/components/ui/button/button-link";
import { Notice } from "@/components/ui/notice/notice";
import type { SetupFailure } from "@/features/repo-setup/phase";
import { ScreenFrame } from "@/features/repo-setup/screen-frame";
import { READ_ONLY_WARNING, SETUP_BODY, SETUP_FAILURE } from "@/features/repo-setup/setup-copy";
import type { SetupState } from "@/lib/content-repo/classify-repo";
import { INSTALLED_APPS } from "@/lib/content-repo/install-url";
import type { RepoRef } from "@/lib/content-repo/installed-repos";

/**
 * Renders the setup screen.
 * @param props - The component props.
 * @param props.repo - The repository that was chosen.
 * @param props.state - What kind of repository it is.
 * @param props.failure - Why the last attempt failed, if it did.
 * @param props.canChoose - Whether there is another repository to choose instead.
 * @param props.onSetUp - Writes the starter files.
 * @param props.onRetry - Lists the installations again, to see a changed permission.
 * @param props.onBack - Returns to the list.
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
  <ScreenFrame icon={FolderPlus} title="Set up this repository for Mokaye?">
    <p className="font-mono text-[14px]">
      {repo.owner}/{repo.name}
    </p>
    <p>{SETUP_BODY[state]}</p>
    {!repo.canWrite && <Notice tone="danger">{READ_ONLY_WARNING}</Notice>}
    {failure && repo.canWrite && <Notice tone="danger">{SETUP_FAILURE[failure]}</Notice>}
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
  </ScreenFrame>
);
