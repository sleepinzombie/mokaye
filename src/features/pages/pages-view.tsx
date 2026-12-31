/**
 * @file The Library: every page on this device as a tree, and the button that starts a new one. It only draws what it is given; `use-pages.ts` reads the pages.
 */

import { PageLists } from "@/components/page-lists";
import { TrashLink } from "@/components/trash-link";
import { TopBar } from "@/components/shell/top-bar";
import { PagesActions, type PublishAll } from "@/features/pages/pages-actions";
import { PublishProblem } from "@/features/pages/publish-problem";
import type { TreeItem } from "@/lib/pages/tree-item";

/**
 * Renders the list of pages.
 * @param props - The component props.
 * @param props.pages - The pages at the top of the tree.
 * @param props.favourites - The favourite pages.
 * @param props.trashed - How many pages are in the Trash.
 * @param props.toast - A message about something just done.
 * @param props.onNew - Called to start a new page.
 * @param props.onOpen - Called with a page's id to open it.
 * @param props.folded - The pages whose subpages are folded away.
 * @param props.onToggle - Called to fold or unfold a page.
 * @param props.publish - The changes that wait to be published.
 * @param props.problem - Why the last publish did not happen.
 * @returns The screen.
 */
export const PagesView = ({
  pages,
  favourites = [],
  trashed = 0,
  toast,
  onNew,
  onOpen,
  folded = new Set(),
  onToggle = () => {},
  publish,
  problem,
}: {
  pages: readonly TreeItem[];
  favourites?: readonly TreeItem[];
  trashed?: number;
  toast?: React.ReactNode;
  onNew: () => void;
  onOpen: (id: string) => void;
  folded?: ReadonlySet<string>;
  onToggle?: (id: string) => void;
  publish?: PublishAll;
  problem?: string;
}) => (
  <div className="flex min-h-0 flex-1 flex-col">
    <TopBar breadcrumb={["Library"]} actions={<PagesActions onNew={onNew} publish={publish} />} />
    {problem && <PublishProblem problem={problem} />}
    <div className="min-h-0 flex-1 overflow-y-auto px-1 py-3 lg:py-8">
      {pages.length === 0 ? (
        <p className="text-muted-foreground px-3 py-10 text-center text-[15px]">
          No pages yet. Start one with New page.
        </p>
      ) : (
        <PageLists
          items={pages}
          favourites={favourites}
          label="Pages"
          folded={folded}
          onToggle={onToggle}
          onOpen={onOpen}
        />
      )}
      {trashed > 0 && <TrashLink count={trashed} />}
    </div>
    {toast}
  </div>
);
