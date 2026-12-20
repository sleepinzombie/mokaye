/**
 * @file Holds the app back until a content repository is chosen. Once one is remembered on this
 * device the app opens straight away, with no network. Settings stays reachable throughout so the
 * owner can always sign out.
 */

"use client";

import { usePathname } from "next/navigation";

import { PhaseScreen } from "@/features/repo-setup/phase-screen";
import { useContentRepo } from "@/features/repo-setup/use-content-repo";

/**
 * Renders the app, or the screen for the current step of choosing and downloading a repository.
 * @param props - The component props.
 * @param props.appSlug - The GitHub App's slug, used for the install link.
 * @param props.children - The app, shown once a repository is chosen and downloaded.
 * @returns The app, or the screen for the current step.
 */
export const RepoGate = ({
  appSlug,
  children,
}: {
  appSlug: string | undefined;
  children: React.ReactNode;
}) => {
  const pathname = usePathname();
  const { phase, progress, pick, setUp, back, retry, canChoose } = useContentRepo();

  if (phase.name === "ready" || pathname.startsWith("/settings")) return children;

  return (
    <PhaseScreen
      phase={phase}
      progress={progress}
      appSlug={appSlug}
      canChoose={canChoose}
      onPick={(repo) => void pick(repo)}
      onSetUp={(setup) => void setUp(setup.repo, setup.found)}
      onBack={back}
      onRetry={retry}
    />
  );
};
