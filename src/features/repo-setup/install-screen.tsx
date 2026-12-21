/**
 * @file The screen shown when the GitHub App is installed on no repository: what to do, a link to
 * install it, and a way to check again once that is done.
 */

import { PackagePlus } from "lucide-react";

import { PRIMARY_ACTION, SECONDARY_ACTION } from "@/features/repo-setup/action-classes";
import { CreateRepoLink } from "@/features/repo-setup/create-repo-link";
import { ScreenFrame } from "@/features/repo-setup/screen-frame";
import { installUrl } from "@/lib/content-repo/install-url";

/**
 * Renders the install screen.
 * @param props - The component props.
 * @param props.appSlug - The GitHub App's slug, when configured.
 * @param props.onRetry - Looks for the installation again.
 * @returns The screen.
 */
export const InstallScreen = ({
  appSlug,
  onRetry,
}: {
  appSlug: string | undefined;
  onRetry: () => void;
}) => (
  <ScreenFrame icon={PackagePlus} title="Mokaye is not installed on a repository yet">
    <p>
      Install the Mokaye GitHub App on the repository that will hold your notes, then come back and
      check again.
    </p>
    <a
      href={installUrl(appSlug)}
      target="_blank"
      rel="noopener noreferrer"
      className={PRIMARY_ACTION}
    >
      Install the app on GitHub
    </a>
    <button type="button" className={SECONDARY_ACTION} onClick={onRetry}>
      Check again
    </button>
    <CreateRepoLink next="install the app on it and check again" />
  </ScreenFrame>
);
