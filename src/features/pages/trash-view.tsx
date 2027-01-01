/**
 * @file The Trash: the pages moved there, when each was moved, and a way to bring one back. It only draws what it is
 * given.
 */

import { TopBar } from "@/components/shell/top-bar";
import { TrashItem } from "@/features/pages/trash-item";
import { LIST_ADDRESS } from "@/lib/pages/address";
import type { TrashedRow } from "@/lib/pages/trash";

/**
 * Renders the Trash.
 * @param props - The component props.
 * @param props.pages - The pages, the last moved first.
 * @param props.onRestore - Called with a page's id to bring it back.
 * @param props.onDelete - Called with a page's id to ask about deleting it for good.
 * @param props.offline - Whether there is no connection, without which nothing can be deleted.
 * @returns The screen.
 */
export const TrashView = ({
  pages,
  onRestore,
  onDelete,
  offline = false,
}: {
  pages: readonly TrashedRow[];
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  offline?: boolean;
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
            {pages.map((page) => (
              <TrashItem
                key={page.id}
                page={page}
                offline={offline}
                onRestore={onRestore}
                onDelete={onDelete}
              />
            ))}
          </ul>
        )}
        {offline && pages.length > 0 && (
          <p className="text-muted-foreground px-3 py-2 text-[13px]">
            Deleting permanently needs a connection.
          </p>
        )}
      </div>
    </div>
  </div>
);
