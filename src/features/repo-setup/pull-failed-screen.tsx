/**
 * @file The screen shown when the first download stopped, for example because the connection was
 * lost or the session ended. What had arrived is kept, and the next attempt carries on from there.
 */

import { CloudOff } from "lucide-react";

import { Button } from "@/components/ui/button/button";
import { ButtonLink } from "@/components/ui/button/button-link";
import { MessagePanel } from "@/components/ui/message-panel/message-panel";
import { RepoName } from "@/features/repo-setup/repo-name";
import { SetupSteps } from "@/features/repo-setup/setup-steps";
import type { PullTarget } from "@/lib/content-repo/pull-repo";

/**
 * Renders the screen shown when the download stopped.
 * @param props - The component props.
 * @param props.target - The repository being downloaded.
 * @param props.signedOut - Whether it stopped because the session ended.
 * @param props.onRetry - Called to try again.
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
  <MessagePanel
    icon={CloudOff}
    tone="danger"
    title={signedOut ? "Your session has ended" : "The download stopped"}
    before={<SetupSteps step="download" />}
    actions={
      signedOut ? (
        <ButtonLink href="/auth/login" variant="primary">
          Sign in with GitHub
        </ButtonLink>
      ) : (
        <Button variant="primary" onClick={onRetry}>
          Try again
        </Button>
      )
    }
  >
    <RepoName repo={target} />
    <p>
      {signedOut
        ? "Sign in again to carry on. What has already arrived is kept."
        : "What has already arrived is kept, and the download carries on from there. Check the connection and try again."}
    </p>
  </MessagePanel>
);
