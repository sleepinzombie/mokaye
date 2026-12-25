/**
 * @file The notice shown when a new version of the app is ready. It sits above the bottom bar and asks the
 * owner to reload, because switching under an open page could break it. It also starts the service worker,
 * which is why it is always mounted in the shell.
 */

"use client";

import { Button } from "@/components/ui/button/button";
import { Notice } from "@/components/ui/notice/notice";
import { useServiceWorker } from "@/hooks/use-service-worker";

/**
 * Renders the update notice, or nothing while there is no new version.
 * @returns The notice, or `null`.
 */
export const UpdateNotice = () => {
  const { updateReady, applyUpdate } = useServiceWorker();
  if (!updateReady) return null;

  return (
    <Notice
      bar
      action={
        <Button variant="primary" size="sm" onClick={applyUpdate}>
          Reload
        </Button>
      }
    >
      A new version of Mokaye is ready.
    </Notice>
  );
};
