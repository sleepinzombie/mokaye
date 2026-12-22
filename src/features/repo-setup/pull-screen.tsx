/**
 * @file The screen shown while the repository is downloaded for the first time: its name, a progress
 * bar and a count of files. Before the first count arrives, while the tree is being read, the bar is
 * empty and the text says what is happening.
 */

import { CloudDownload } from "lucide-react";

import { MessagePanel } from "@/components/ui/message-panel/message-panel";
import { ProgressBar } from "@/components/ui/progress-bar/progress-bar";
import { RepoName } from "@/features/repo-setup/repo-name";
import { SetupSteps } from "@/features/repo-setup/setup-steps";
import type { PullProgress, PullTarget } from "@/lib/content-repo/pull-repo";

/**
 * Renders the screen shown while the notes are downloaded.
 * @param props - The component props.
 * @param props.target - The repository being downloaded.
 * @param props.progress - How far it has got, or null before the first count is known.
 * @returns The screen.
 */
export const PullScreen = ({
  target,
  progress,
}: {
  target: PullTarget;
  progress: PullProgress | null;
}) => (
  <MessagePanel
    icon={CloudDownload}
    title="Downloading your notes"
    before={<SetupSteps step="download" />}
  >
    <RepoName repo={target} />
    <ProgressBar
      label="Download progress"
      value={progress && progress.total > 0 ? progress.done : undefined}
      max={progress && progress.total > 0 ? progress.total : undefined}
    />
    <p aria-live="polite">
      {progress
        ? `${progress.done} of ${progress.total} ${progress.total === 1 ? "file" : "files"}`
        : "Reading your repository…"}
    </p>
  </MessagePanel>
);
