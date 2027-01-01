/**
 * @file Pages shown as a tree: each page, and under it, indented, its subpages, which can be folded away. It is
 * lists inside lists with a button to fold each, so it works with a keyboard and a screen reader as any list does.
 */

import { TreeRow } from "@/components/tree-row";
import type { TreeItem } from "@/lib/pages/tree-item";

/**
 * Renders one level of the tree and, inside it, the levels below.
 * @param props - The component props.
 * @param props.items - The pages of this level.
 * @param props.label - The list's name, for the top level.
 * @param props.folded - The ids of the pages whose subpages are folded away.
 * @param props.onToggle - Called to fold or unfold a page.
 * @param props.onOpen - Called with a page's id to open it.
 * @param props.compact - Whether to draw the small rows of the sidebar.
 * @param props.current - The id of the page that is open.
 * @param props.nested - Whether it sits under a page.
 * @returns The list.
 */
export const PageTree = ({
  items,
  label,
  folded,
  onToggle,
  onOpen,
  compact = false,
  current,
  nested = false,
}: {
  items: readonly TreeItem[];
  label?: string;
  folded: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  compact?: boolean;
  current?: string;
  nested?: boolean;
}) => {
  // A tree without subpages looks like a plain list, with no room kept for fold buttons.
  const branches = nested || items.some((item) => item.children.length > 0);
  return (
    <ul
      aria-label={label}
      className={nested ? (compact ? "pl-3" : "pl-5") : "mx-auto max-w-(--content-max)"}
    >
      {items.map((item) => {
        const open = item.children.length > 0 ? !folded.has(item.id) : null;
        return (
          <TreeRow
            key={item.id}
            item={item}
            open={open}
            aligned={branches}
            compact={compact}
            current={item.id === current}
            onToggle={onToggle}
            onOpen={onOpen}
          >
            {open && (
              <PageTree
                items={item.children}
                folded={folded}
                onToggle={onToggle}
                onOpen={onOpen}
                compact={compact}
                current={current}
                nested
              />
            )}
          </TreeRow>
        );
      })}
    </ul>
  );
};
