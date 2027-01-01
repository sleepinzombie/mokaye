/**
 * @file One page in the Trash: what it is, when it was moved there, and the ways to bring it back or delete it.
 */

import { FileText, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button/button";
import { IconButton } from "@/components/ui/icon-button/icon-button";
import type { TrashedRow } from "@/lib/pages/trash";

/**
 * Renders the row.
 * @param props - The component props.
 * @param props.page - The page.
 * @param props.onRestore - Called with its id to bring it back.
 * @param props.onDelete - Called with its id to ask about deleting it for good.
 * @param props.offline - Whether there is no connection, without which nothing can be deleted.
 * @returns The list item.
 */
export const TrashItem = ({
  page,
  onRestore,
  onDelete,
  offline,
}: {
  page: TrashedRow;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  offline: boolean;
}) => {
  const { id, title, icon, moved, subpages, due } = page;
  const name = title || "Untitled";
  return (
    <li className="flex min-h-12 items-center gap-3 px-3 py-1">
      <span aria-hidden className="text-muted-foreground w-[18px] shrink-0 text-center">
        {icon ?? <FileText size={18} strokeWidth={1.75} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px]">{name}</span>
        <span className="text-muted-foreground block text-[13px]">
          Moved {moved}
          {subpages > 0 && `, with ${subpages} ${subpages === 1 ? "subpage" : "subpages"}`}
        </span>
        {due && (
          <span className="text-warning block text-[13px]">Deletes with your next Publish all</span>
        )}
      </span>
      <Button size="sm" aria-label={`Restore ${name}`} onClick={() => onRestore(id)}>
        Restore
      </Button>
      <IconButton
        icon={Trash2}
        label={`Delete ${name} permanently`}
        disabled={offline}
        onClick={() => onDelete(id)}
      />
    </li>
  );
};
