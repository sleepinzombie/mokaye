/**
 * @file The page shown, while the browser is offline, for an address that was never opened on this
 * device. It is kept with the app, so it opens with no network.
 */

import { WifiOff } from "lucide-react";

import { ButtonLink } from "@/components/ui/button/button-link";
import { MessagePanel } from "@/components/ui/message-panel/message-panel";

/**
 * Renders the offline page.
 * @returns The page.
 */
const Page = () => (
  <MessagePanel
    icon={WifiOff}
    title="This page is not available offline"
    actions={
      <ButtonLink href="/" variant="primary">
        Back to Today
      </ButtonLink>
    }
  >
    <p>
      It has not been opened on this device yet. Go back to Today, or try again when you are online.
    </p>
  </MessagePanel>
);

export default Page;
