/**
 * @file Holds the app back until a content repository is chosen. Once one is remembered on this
 * device the app opens straight away, with no network. Settings stays reachable throughout so the
 * owner can always sign out.
 */

"use client";

import { usePathname } from "next/navigation";

import { ChooseScreen } from "@/features/repo-setup/choose-screen";
import { ErrorScreen } from "@/features/repo-setup/error-screen";
import { InstallScreen } from "@/features/repo-setup/install-screen";
import { ProblemScreen } from "@/features/repo-setup/problem-screen";
import { SetupScreen } from "@/features/repo-setup/setup-screen";
import { useContentRepo } from "@/features/repo-setup/use-content-repo";

/**
 * Renders the app, or the screen for the current step of choosing a repository.
 * @param props - The component props.
 * @param props.appSlug - The GitHub App's slug, used for the install link.
 * @param props.children - The app, shown once a repository is chosen.
 * @returns The screen for the current step.
 */
export const RepoGate = ({
  appSlug,
  children,
}: {
  appSlug: string | undefined;
  children: React.ReactNode;
}) => {
  const pathname = usePathname();
  const { phase, pick, setUp, back, retry, canChoose } = useContentRepo();

  if (phase.name === "ready" || pathname.startsWith("/settings")) return children;

  switch (phase.name) {
    case "no-installation":
      return <InstallScreen appSlug={appSlug} onRetry={retry} />;
    case "choose":
      return <ChooseScreen repos={phase.repos} onPick={(repo) => void pick(repo)} />;
    case "setup":
      return (
        <SetupScreen
          repo={phase.repo}
          state={phase.state}
          failure={phase.failure}
          canChoose={canChoose}
          onSetUp={() => void setUp(phase.repo, phase.found)}
          onBack={back}
        />
      );
    case "problem":
      return (
        <ProblemScreen
          repo={phase.repo}
          state={phase.state}
          canChoose={canChoose}
          onBack={back}
          onRetry={() => void pick(phase.repo)}
        />
      );
    case "error":
      return <ErrorScreen signedOut={phase.signedOut} onRetry={retry} />;
    default:
      return (
        <p
          role="status"
          className="text-muted-foreground flex flex-1 items-center justify-center text-[15px]"
        >
          {phase.name === "checking" || phase.name === "setting-up"
            ? `${phase.name === "checking" ? "Checking" : "Setting up"} ${phase.repo.owner}/${phase.repo.name}…`
            : "Looking for your repositories…"}
        </p>
      );
  }
};
