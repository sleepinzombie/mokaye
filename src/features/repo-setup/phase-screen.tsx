/**
 * @file Shows the screen for one step of choosing and downloading the content repository. It only
 * renders: what each step does is decided by the hook that owns the phase.
 */

import { ChooseScreen } from "@/features/repo-setup/choose-screen";
import { ErrorScreen } from "@/features/repo-setup/error-screen";
import { InstallScreen } from "@/features/repo-setup/install-screen";
import type { Phase } from "@/features/repo-setup/phase";
import { ProblemScreen } from "@/features/repo-setup/problem-screen";
import { PullFailedScreen } from "@/features/repo-setup/pull-failed-screen";
import { PullScreen } from "@/features/repo-setup/pull-screen";
import { SetupScreen } from "@/features/repo-setup/setup-screen";
import type { RepoRef } from "@/lib/content-repo/installed-repos";
import type { PullProgress } from "@/lib/content-repo/pull-repo";

const STATUS_CLASSES = "text-muted-foreground flex flex-1 items-center justify-center text-[15px]";

/**
 * Words for the steps that only wait.
 * @param phase - The step.
 * @returns What is happening.
 */
const statusText = (phase: Phase): string => {
  if (phase.name === "checking") return `Checking ${phase.repo.owner}/${phase.repo.name}…`;
  if (phase.name === "setting-up") return `Setting up ${phase.repo.owner}/${phase.repo.name}…`;
  return "Looking for your repositories…";
};

/** What the screen needs: the phase to show and what each button does. */
export type PhaseScreenProps = {
  phase: Phase;
  progress: PullProgress | null;
  appSlug: string | undefined;
  canChoose: boolean;
  onPick: (repo: RepoRef) => void;
  onSetUp: (phase: Extract<Phase, { name: "setup" }>) => void;
  onBack: () => void;
  onRetry: () => void;
};

/**
 * Renders the screen for a phase.
 * @param props - The component props.
 * @param props.phase - The step the choice has got to.
 * @param props.progress - How far the download has got, once it has started.
 * @param props.appSlug - The GitHub App's slug, used for the install link.
 * @param props.canChoose - Whether there is more than one repository to choose from.
 * @param props.onPick - Checks the repository the owner chose.
 * @param props.onSetUp - Writes the starter files into a repository.
 * @param props.onBack - Returns to the list of repositories.
 * @param props.onRetry - Starts again.
 * @returns The screen.
 */
export const PhaseScreen = ({
  phase,
  progress,
  appSlug,
  canChoose,
  onPick,
  onSetUp,
  onBack,
  onRetry,
}: PhaseScreenProps) => {
  switch (phase.name) {
    case "no-installation":
      return <InstallScreen appSlug={appSlug} onRetry={onRetry} />;
    case "choose":
      return <ChooseScreen repos={phase.repos} onPick={onPick} />;
    case "setup":
      return (
        <SetupScreen
          repo={phase.repo}
          state={phase.state}
          failure={phase.failure}
          canChoose={canChoose}
          onSetUp={() => onSetUp(phase)}
          onRetry={onRetry}
          onBack={onBack}
        />
      );
    case "problem":
      return (
        <ProblemScreen
          repo={phase.repo}
          state={phase.state}
          canChoose={canChoose}
          onBack={onBack}
          onRetry={() => onPick(phase.repo)}
        />
      );
    case "pulling":
      return <PullScreen target={phase.target} progress={progress} />;
    case "pull-failed":
      return (
        <PullFailedScreen target={phase.target} signedOut={phase.signedOut} onRetry={onRetry} />
      );
    case "error":
      return <ErrorScreen signedOut={phase.signedOut} onRetry={onRetry} />;
    default:
      return (
        <p role="status" className={STATUS_CLASSES}>
          {statusText(phase)}
        </p>
      );
  }
};
