/**
 * @file The pages in the sidebar, as a tree.
 */

"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { PageLists } from "@/components/page-lists";
import { TrashLink } from "@/components/trash-link";
import { useFolded } from "@/hooks/use-folded";
import { useSidebarTree } from "@/hooks/use-sidebar-tree";
import { goTo, isPagesAddress, pageAddress } from "@/lib/pages/address";

/**
 * Renders the tree.
 * @returns The tree, or nothing until there are pages to show.
 */
export const SidebarTree = () => {
  const library = useSidebarTree();
  const { folded, toggle } = useFolded();
  const router = useRouter();
  const current = useSearchParams()?.get("id") ?? undefined;
  if (!library || (library.items.length === 0 && library.trashed === 0)) return null;
  /**
   * Opens a page, without loading anything when the pages screen is already open.
   * @param id - The page.
   */
  const open = (id: string): void => {
    if (isPagesAddress(window.location.pathname)) goTo(pageAddress(id));
    else router.push(pageAddress(id));
  };
  return (
    <div className="-mx-1 min-h-0 overflow-y-auto px-1 py-1">
      <PageLists
        items={library.items}
        favourites={library.favourites}
        label="Page tree"
        folded={folded}
        onToggle={toggle}
        onOpen={open}
        current={current}
        compact
      />
      {library.trashed > 0 && <TrashLink count={library.trashed} compact />}
    </div>
  );
};
