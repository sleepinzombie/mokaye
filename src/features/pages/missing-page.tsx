/**
 * @file What an address shows when this device does not have its page.
 */

import { FileQuestion } from "lucide-react";

import { AppLink } from "@/components/shell/app-link";
import { buttonClasses } from "@/components/ui/button/button-classes";
import { MessagePanel } from "@/components/ui/message-panel/message-panel";
import { LIST_ADDRESS } from "@/lib/pages/address";

/**
 * Renders the message, with a way to the list.
 * @returns The screen.
 */
export const MissingPage = () => {
  return (
    <MessagePanel
      icon={FileQuestion}
      title="This page is not on this device"
      actions={
        <AppLink
          href={LIST_ADDRESS}
          className={buttonClasses({
            variant: "primary",
            size: "md",
            shape: "rounded",
            pressed: false,
          })}
        >
          See all pages
        </AppLink>
      }
    >
      <p>It may have been written on another device, or removed.</p>
    </MessagePanel>
  );
};
