/**
 * @file The pages as the Library and the sidebar list them: the favourites first, when there are any, and then the
 * whole tree.
 */

import { PageTree } from "@/components/page-tree";
import type { TreeItem } from "@/lib/pages/tree-item";

/**
 * Renders the lists.
 * @param props - The component props.
 * @param props.items - The pages at the top of the tree.
 * @param props.favourites - The favourite pages, without their subpages.
 * @param props.label - The tree's name.
 * @param props.folded - The ids of the pages whose subpages are folded away.
 * @param props.onToggle - Called to fold or unfold a page.
 * @param props.onOpen - Called with a page's id to open it.
 * @param props.compact - Whether to draw the small rows of the sidebar.
 * @param props.current - The id of the page that is open.
 * @returns The tree, with the favourites above it.
 */
export const PageLists = ({
  items,
  favourites,
  label,
  folded,
  onToggle,
  onOpen,
  compact = false,
  current,
}: {
  items: readonly TreeItem[];
  favourites: readonly TreeItem[];
  label: string;
  folded: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  compact?: boolean;
  current?: string;
}) => {
  const shared = { folded, onToggle, onOpen, compact, current };
  if (favourites.length === 0) return <PageTree items={items} label={label} {...shared} />;
  const heading = `text-muted-foreground mx-auto max-w-(--content-max) text-[13px] font-medium ${compact ? "px-2 py-1" : "px-3 py-2"}`;
  return (
    <>
      <h2 className={heading}>Favourites</h2>
      <PageTree items={favourites} label="Favourites" {...shared} />
      <h2 className={`${heading} ${compact ? "mt-2" : "mt-4"}`}>All pages</h2>
      <PageTree items={items} label={label} {...shared} />
    </>
  );
};
