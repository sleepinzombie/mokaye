/**
 * @file The Inbox: the captured notes that have not been filed, newest first. It only draws what it is given.
 */

import { TopBar } from "@/components/shell/top-bar";
import { InboxItem } from "@/features/pages/inbox-item";
import type { InboxRow } from "@/lib/pages/inbox";

/**
 * Renders the Inbox.
 * @param props - The component props.
 * @param props.notes - The notes, the newest first.
 * @param props.onDelete - Called with a note's path to delete it.
 * @param props.toast - A message about something just done.
 * @returns The screen.
 */
export const InboxView = ({
  notes,
  onDelete,
  toast,
}: {
  notes: readonly InboxRow[];
  onDelete: (path: string) => void;
  toast?: React.ReactNode;
}) => (
  <div className="flex min-h-0 flex-1 flex-col">
    <TopBar breadcrumb={["Inbox"]} />
    <div className="min-h-0 flex-1 overflow-y-auto px-1 py-3 lg:py-8">
      <div className="mx-auto max-w-(--content-max)">
        {notes.length === 0 ? (
          <p className="text-muted-foreground px-3 py-8 text-center text-[15px]">
            Nothing to sort. Press + to note something down.
          </p>
        ) : (
          <ul aria-label="Notes in the Inbox">
            {notes.map((note) => (
              <InboxItem key={note.id} note={note} onDelete={onDelete} />
            ))}
          </ul>
        )}
      </div>
    </div>
    {toast}
  </div>
);
