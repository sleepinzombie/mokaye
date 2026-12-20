/**
 * @file The screen shown while the repository is downloaded for the first time: its name, a progress
 * bar and a count of files. Before the first count arrives, while the tree is being read, the bar is
 * empty and the text says what is happening.
 */

import { CloudDownload } from "lucide-react";

import { ScreenFrame } from "@/features/repo-setup/screen-frame";
import type { PullProgress, PullTarget } from "@/lib/content-repo/pull-repo";

/**
 * Renders the download screen.
 * @param props - The component props.
 * @param props.target - The repository being downloaded.
 * @param props.progress - How many files are done of how many, or `null` before the count is known.
 * @returns The screen.
 */
export const PullScreen = ({
  target,
  progress,
}: {
  target: PullTarget;
  progress: PullProgress | null;
}) => {
  const percent =
    progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <ScreenFrame icon={CloudDownload} title="Downloading your notes">
      <p className="font-mono text-[14px]">
        {target.owner}/{target.name}
      </p>
      <div
        role="progressbar"
        aria-label="Download progress"
        aria-valuemin={0}
        aria-valuemax={progress?.total}
        aria-valuenow={progress?.done}
        className="bg-muted h-2 w-full overflow-hidden rounded-full"
      >
        <div className="bg-primary h-full rounded-full" style={{ width: `${percent}%` }} />
      </div>
      <p aria-live="polite">
        {progress
          ? `${progress.done} of ${progress.total} ${progress.total === 1 ? "file" : "files"}`
          : "Reading your repository…"}
      </p>
    </ScreenFrame>
  );
};
