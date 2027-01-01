/**
 * @file The reminder shown once when the app opens and edits have waited more than a day to be published.
 */

"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button/button";
import { IconButton } from "@/components/ui/icon-button/icon-button";
import { Notice } from "@/components/ui/notice/notice";

/**
 * Renders the reminder.
 * @param props - The component props.
 * @param props.count - How many pages and files wait.
 * @param props.onShow - Called to open the panel.
 * @param props.onClose - Called to put the reminder away.
 * @returns The notice.
 */
export const StaleNotice = ({
  count,
  onShow,
  onClose,
}: {
  count: number;
  onShow: () => void;
  onClose: () => void;
}) => (
  <Notice
    bar
    action={
      <>
        <Button size="sm" onClick={onShow}>
          Show
        </Button>
        <IconButton icon={X} label="Dismiss" compact onClick={onClose} />
      </>
    }
  >
    {count === 1 ? "1 change has" : `${count} changes have`} not been published for more than a day.
  </Notice>
);
