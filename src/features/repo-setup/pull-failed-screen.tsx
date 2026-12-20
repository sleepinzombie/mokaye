/**
 * @file The screen shown when the first download stopped, for example because the connection was
 * lost or the session ended. What had arrived is kept, and the next attempt carries on from there.
 */

import { CloudOff } from "lucide-react";

import { PRIMARY_ACTION, SECONDARY_ACTION } from "@/features/repo-setup/action-classes";
import { ScreenFrame } from "@/features/repo-setup/screen-frame";
import type { PullTarget } from "@/lib/content-repo/pull-repo";

/**
 * Renders the screen for a download that stopped.
 * @param props - The component props.
 * @param props.target - The repository being downloaded.
 * @param props.signedOut - Whether the session ended, so the fix is to sign in again.
 * @param props.onRetry - Carries on with the download.
 * @returns The screen.
 */
export const PullFailedScreen = ({
  target,
  signedOut,
  onRetry,
}: {
  target: PullTarget;
  signedOut: boolean;
  onRetry: () => void;
}) => (
  <ScreenFrame
    icon={CloudOff}
    title={signedOut ? "Your session has ended" : "The download stopped"}
  >
    <p className="font-mono text-[14px]">
      {target.owner}/{target.name}
    </p>
    <p>
      {signedOut
        ? "Sign in again to carry on. What has already arrived is kept."
        : "What has already arrived is kept, and the download carries on from there. Check the connection and try again."}
    </p>
    {signedOut ? (
      <a href="/auth/login" className={PRIMARY_ACTION}>
        Sign in with GitHub
      </a>
    ) : (
      <button type="button" className={SECONDARY_ACTION} onClick={onRetry}>
        Try again
      </button>
    )}
  </ScreenFrame>
);
