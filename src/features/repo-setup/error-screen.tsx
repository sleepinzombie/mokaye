/**
 * @file The screen shown when GitHub could not be asked, for example while offline, or when the
 * session has ended. A repository that is already remembered never reaches it, because that opens the
 * app without the network.
 */

import { CloudOff } from "lucide-react";

import { PRIMARY_ACTION, SECONDARY_ACTION } from "@/features/repo-setup/action-classes";
import { ScreenFrame } from "@/features/repo-setup/screen-frame";

/**
 * Renders the error screen.
 * @param props - The component props.
 * @param props.signedOut - Whether the session ended, so the fix is to sign in again.
 * @param props.onRetry - Tries again.
 * @returns The screen.
 */
export const ErrorScreen = ({
  signedOut,
  onRetry,
}: {
  signedOut: boolean;
  onRetry: () => void;
}) => (
  <ScreenFrame
    icon={CloudOff}
    title={signedOut ? "Your session has ended" : "Could not reach GitHub"}
  >
    <p>
      {signedOut
        ? "Sign in again to choose the repository for your notes."
        : "Mokaye needs the network once to find your repository. Check the connection and try again."}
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
