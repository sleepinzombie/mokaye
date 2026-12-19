/**
 * @file The screen for a chosen repository that cannot be opened: empty, from a newer app, not a
 * Mokaye repository, or with an unreadable settings file. It names the repository, says why, and
 * offers to choose another or check again.
 */

import { SECONDARY_ACTION } from "@/features/repo-setup/action-classes";
import type { Problem } from "@/features/repo-setup/phase";
import { PROBLEM_COPY } from "@/features/repo-setup/problem-copy";
import { ScreenFrame } from "@/features/repo-setup/screen-frame";
import type { RepoRef } from "@/lib/content-repo/installed-repos";

/**
 * Renders the problem screen.
 * @param props - The component props.
 * @param props.repo - The repository that was chosen.
 * @param props.state - Why it cannot be opened.
 * @param props.canChoose - Whether there is another repository to choose instead.
 * @param props.onBack - Returns to the list.
 * @param props.onRetry - Looks at the repository again.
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
    <ScreenFrame icon={copy.icon} title={copy.title}>
      <p className="font-mono text-[14px]">
        {repo.owner}/{repo.name}
      </p>
      <p>{copy.body}</p>
      {canChoose && (
        <button type="button" className={SECONDARY_ACTION} onClick={onBack}>
          Choose another repository
        </button>
      )}
      <button type="button" className={SECONDARY_ACTION} onClick={onRetry}>
        Check again
      </button>
    </ScreenFrame>
  );
};
