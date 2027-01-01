/**
 * @file The Trash: the pages moved there, when each was moved, and a way to bring one back. It only draws what it is
 * given.
 */

import { FileText } from "lucide-react";

import { TopBar } from "@/components/shell/top-bar";
import { Button } from "@/components/ui/button/button";
import { LIST_ADDRESS } from "@/lib/pages/address";
import type { TrashedRow } from "@/lib/pages/trash";

/**
 * Renders the Trash.
 * @param props - The component props.
 * @param props.pages - The pages, the last moved first.
 * @param props.onRestore - Called with a page's id to bring it back.
 * @returns The screen.
 */
export const TrashView = ({
  pages,
  onRestore,
}: {
  pages: readonly TrashedRow[];
  onRestore: (id: string) => void;
}) => (
  <div className="flex min-h-0 flex-1 flex-col">
    <TopBar breadcrumb={["Library", "Trash"]} back={LIST_ADDRESS} />
    <div className="min-h-0 flex-1 overflow-y-auto px-1 py-3 lg:py-8">
      <div className="mx-auto max-w-(--content-max)">
        {/* A phone's bar leaves the title to the screen. The bar still holds the heading for screen readers. */}
        <p aria-hidden className="px-3 py-2 text-[17px] font-semibold tracking-tight lg:hidden">
          Trash
        </p>
        {pages.length === 0 ? (
          <p className="text-muted-foreground px-3 py-8 text-center text-[15px]">
            The Trash is empty.
          </p>
        ) : (
          <ul aria-label="Pages in the Trash">
            {pages.map(({ id, title, icon, moved, subpages, due }) => (
              <li key={id} className="flex min-h-12 items-center gap-3 px-3 py-1">
                <span aria-hidden className="text-muted-foreground w-[18px] shrink-0 text-center">
                  {icon ?? <FileText size={18} strokeWidth={1.75} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px]">{title || "Untitled"}</span>
                  <span className="text-muted-foreground block text-[13px]">
                    Moved {moved}
                    {subpages > 0 &&
                      `, with ${subpages} ${subpages === 1 ? "subpage" : "subpages"}`}
                  </span>
                  {due && (
                    <span className="text-warning block text-[13px]">
                      Deletes with your next Publish all
                    </span>
                  )}
                </span>
                <Button
                  size="sm"
                  aria-label={`Restore ${title || "Untitled"}`}
                  onClick={() => onRestore(id)}
                >
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  </div>
);
