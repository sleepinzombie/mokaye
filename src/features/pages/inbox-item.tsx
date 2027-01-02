/**
 * @file One note in the Inbox: its first lines, when it was captured, and a way to delete it.
 */

import { Trash2 } from "lucide-react";

import { AppLink } from "@/components/shell/app-link";
import { IconButton } from "@/components/ui/icon-button/icon-button";
import { noteAddress } from "@/lib/pages/address";
import type { InboxRow } from "@/lib/pages/inbox";

/**
 * Renders the row.
 * @param props - The component props.
 * @param props.note - The note.
 * @param props.onDelete - Called with its path to delete it.
 * @returns The list item.
 */
export const InboxItem = ({
  note,
  onDelete,
}: {
  note: InboxRow;
  onDelete: (path: string) => void;
}) => (
  <li className="border-border flex items-center gap-2 border-b px-1 last:border-b-0">
    <AppLink
      href={noteAddress(note.id)}
      className="hover:bg-accent min-w-0 flex-1 rounded-md px-2 py-2.5 transition-colors duration-(--duration-fast)"
    >
      <span className="line-clamp-2 text-[15px] whitespace-pre-line">
        {note.text || "Empty note"}
      </span>
      <span className="text-muted-foreground block text-[13px]">{note.captured}</span>
    </AppLink>
    <IconButton
      icon={Trash2}
      label={`Delete note: ${note.text.split("\n")[0] || "empty"}`}
      onClick={() => onDelete(note.path)}
    />
  </li>
);
