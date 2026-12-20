/**
 * @file The notice shown when a new version of the app is ready. It sits above the bottom bar and asks the
 * owner to reload, because switching under an open page could break it. It also starts the service worker,
 * which is why it is always mounted in the shell.
 */

"use client";

import { useServiceWorker } from "@/hooks/use-service-worker";

/**
 * Renders the update notice, or nothing while there is no new version.
 * @returns The notice, or `null`.
 */
export const UpdateNotice = () => {
  const { updateReady, applyUpdate } = useServiceWorker();
  if (!updateReady) return null;

  return (
    <div
      role="status"
      className="bg-primary-subtle text-foreground border-border flex items-center justify-between gap-3 border-t px-4 py-2 text-[14px]"
    >
      <span>A new version of Mokaye is ready.</span>
      <button
        type="button"
        className="bg-primary text-primary-foreground hover:bg-primary-hover h-9 shrink-0 rounded-md px-4 text-[14px] font-medium"
        onClick={applyUpdate}
      >
        Reload
      </button>
    </div>
  );
};
