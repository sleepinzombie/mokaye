/**
 * @file The screen for a chosen repository that cannot be opened: empty, from a newer app, not a
 * Mokaye repository, or with an unreadable settings file. It names the repository, says why, and
 * offers to choose another or check again.
 */

import { Button } from "@/components/ui/button/button";
import { MessagePanel } from "@/components/ui/message-panel/message-panel";
import type { Problem } from "@/features/repo-setup/phase";
import { PROBLEM_COPY } from "@/features/repo-setup/problem-copy";
import { RepoName } from "@/features/repo-setup/repo-name";
import { SetupSteps } from "@/features/repo-setup/setup-steps";
import type { RepoRef } from "@/lib/content-repo/installed-repos";

/**
 * Renders the screen shown when a repository cannot be used as it is.
 * @param props - The component props.
 * @param props.repo - The repository.
 * @param props.state - What is wrong with it.
 * @param props.canChoose - Whether there is another repository to choose instead.
 * @param props.onBack - Called to go back to the list of repositories.
 * @param props.onRetry - Called to check the repository again.
 * @returns The screen.
 */
export const ProblemScreen = ({
  repo,
  state,
  canChoose,
  onBack,
  onRetry,
}: {
  repo: RepoRef;
  state: Problem;
  canChoose: boolean;
  onBack: () => void;
  onRetry: () => void;
}) => {
  const copy = PROBLEM_COPY[state];
  return (
    <MessagePanel
      icon={copy.icon}
      tone="danger"
      title={copy.title}
      before={<SetupSteps step="set-up" />}
      actions={
        <>
          <Button variant="primary" onClick={onRetry}>
            Check again
          </Button>
          {canChoose && <Button onClick={onBack}>Choose another repository</Button>}
        </>
      }
    >
      <RepoName repo={repo} />
      <p>{copy.body}</p>
    </MessagePanel>
  );
};
