/**
 * @file The part of the sync panel that lists what is not published, with the button that publishes it all.
 */

import { AppLink } from "@/components/shell/app-link";
import { Button } from "@/components/ui/button/button";
import type { SyncStatus } from "@/lib/sync/status";

/**
 * Renders the list, or says that nothing waits.
 * @param props - The component props.
 * @param props.status - Where the edits are.
 * @param props.onPublishAll - Called to publish everything that waits.
 * @param props.onLeave - Called when a page is opened from the list.
 * @returns The content.
 */
export const SyncWaiting = ({
  status,
  onPublishAll,
  onLeave,
}: {
  status: SyncStatus;
  onPublishAll: () => void;
  onLeave: () => void;
}) => {
  const { waiting, busy, online } = status;
  if (waiting.length === 0) {
    return <p className="text-muted-foreground text-[14px]">Everything here is on GitHub.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-[14px] font-semibold">Not published</h3>
      <ul aria-label="Not published" className="divide-border divide-y">
        {waiting.map(({ path, name, href }) => (
          <li key={path} className="flex min-h-11 items-center text-[15px]">
            {href ? (
              <AppLink
                href={href}
                onClick={onLeave}
                className="min-w-0 flex-1 truncate py-2 underline-offset-4 hover:underline"
              >
                {name}
              </AppLink>
            ) : (
              <span className="min-w-0 flex-1 truncate">{name}</span>
            )}
          </li>
        ))}
      </ul>
      <Button variant="primary" busy={busy} disabled={!online} onClick={onPublishAll}>
        Publish all ({waiting.length})
      </Button>
    </div>
  );
};
