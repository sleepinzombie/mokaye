/**
 * @file The screen shown when the GitHub App is installed on no repository: what to do, a link to
 * install it, and a way to check again once that is done.
 */

import { PackagePlus } from "lucide-react";

import { Button } from "@/components/ui/button/button";
import { ButtonLink } from "@/components/ui/button/button-link";
import { MessagePanel } from "@/components/ui/message-panel/message-panel";
import { CreateRepoLink } from "@/features/repo-setup/create-repo-link";
import { SetupSteps } from "@/features/repo-setup/setup-steps";
import { installUrl } from "@/lib/content-repo/install-url";

/**
 * Renders the screen that asks for the GitHub App to be installed on a repository.
 * @param props - The component props.
 * @param props.appSlug - The app's slug on GitHub, which builds the install link.
 * @param props.onRetry - Called to check again once it is installed.
 * @returns The screen.
 */
export const InstallScreen = ({
  appSlug,
  onRetry,
}: {
  appSlug: string | undefined;
  onRetry: () => void;
}) => (
  <MessagePanel
    icon={PackagePlus}
    title="Mokaye is not installed on a repository yet"
    before={<SetupSteps step="choose" />}
    actions={
      <>
        <ButtonLink href={installUrl(appSlug)} external variant="primary">
          Install the app on GitHub
        </ButtonLink>
        <Button onClick={onRetry}>Check again</Button>
      </>
    }
  >
    <p>
      Install the Mokaye GitHub App on the repository that will hold your notes, then come back and
      check again.
    </p>
    <CreateRepoLink next="install the app on it and check again" />
  </MessagePanel>
);
