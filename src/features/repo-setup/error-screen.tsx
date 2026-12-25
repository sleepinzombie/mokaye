/**
 * @file The screen shown when GitHub could not be asked, for example while offline, or when the
 * session has ended. A repository that is already remembered never reaches it, because that opens the
 * app without the network.
 */

import { CloudOff } from "lucide-react";

import { Button } from "@/components/ui/button/button";
import { ButtonLink } from "@/components/ui/button/button-link";
import { MessagePanel } from "@/components/ui/message-panel/message-panel";

/**
 * Renders the screen shown when GitHub could not be reached, or the session has ended.
 * @param props - The component props.
 * @param props.signedOut - Whether the session ended.
 * @param props.onRetry - Called to try again.
 * @returns The screen.
 */
export const ErrorScreen = ({
  signedOut,
  onRetry,
}: {
  signedOut: boolean;
  onRetry: () => void;
}) => (
  <MessagePanel
    icon={CloudOff}
    tone="danger"
    title={signedOut ? "Your session has ended" : "Could not reach GitHub"}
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
    <p>
      {signedOut
        ? "Sign in again to choose the repository for your notes."
        : "Mokaye needs the network once to find your repository. Check the connection and try again."}
    </p>
  </MessagePanel>
);
