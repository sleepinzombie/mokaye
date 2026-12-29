/**
 * @file What the pill opens: any problem and what to do about it, the pages that are not published, and when
 * this device last published and last looked.
 */

import { AppLink } from "@/components/shell/app-link";
import { SyncWaiting } from "@/components/shell/sync-waiting";
import { Button } from "@/components/ui/button/button";
import { Notice } from "@/components/ui/notice/notice";
import { Row } from "@/components/ui/row/row";
import { publishProblem } from "@/lib/sync/problem";
import type { SyncStatus } from "@/lib/sync/status";

/**
 * Renders the details.
 * @param props - The component props.
 * @param props.status - Where the edits are.
 * @param props.onPublishAll - Called to publish everything that waits.
 * @param props.onCheck - Called to look for changes now.
 * @param props.onLeave - Called when the panel is left for another screen.
 * @returns The content of the sheet.
 */
export const SyncPanel = ({
  status,
  onPublishAll,
  onCheck,
  onLeave,
}: {
  status: SyncStatus;
  onLeave: () => void;
  onPublishAll: () => void;
  onCheck: () => void;
}) => {
  const { online, problem, left, publishedAt, checkedAt, device } = status;
  return (
    <>
      {!online && (
        <Notice>You are offline. Your edits are safe here. Publish when you are connected.</Notice>
      )}
      {online && problem && <Notice tone="warning">{publishProblem(problem)}</Notice>}
      {left.length > 0 && (
        <Notice tone="warning">
          Could not bring in: {left.join(", ")}. It will be tried again.
        </Notice>
      )}
      <SyncWaiting status={status} onPublishAll={onPublishAll} onLeave={onLeave} />
      <ul className="divide-border border-border divide-y border-t">
        <Row label="Last published" trailing={publishedAt || "Not yet"} />
        <Row
          label="Last checked"
          description={checkedAt || "Not yet"}
          trailing={
            <Button size="sm" disabled={!online} onClick={onCheck}>
              Check now
            </Button>
          }
        />
        <Row
          label="This device"
          description={device}
          trailing={
            <AppLink href="/settings" onClick={onLeave} className="underline underline-offset-4">
              Rename
            </AppLink>
          }
        />
      </ul>
    </>
  );
};
