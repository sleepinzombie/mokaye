/**
 * @file One row of the page tree: the button that folds it, the link to the page and, under it, its subpages.
 */

import { FileText } from "lucide-react";
import type { ReactNode } from "react";

import { FoldButton } from "@/components/fold-button";
import { RowLink } from "@/components/ui/row/row-link";
import { isPlainClick, pageAddress } from "@/lib/pages/address";
import { detailsOf, type TreeItem } from "@/lib/pages/tree-item";

/**
 * Renders the row.
 * @param props - The component props.
 * @param props.item - The page.
 * @param props.open - Whether its subpages show, or `null` when it has none.
 * @param props.aligned - Whether to keep room for the fold button, because a row beside it has one.
 * @param props.compact - Whether to draw the small row of the sidebar.
 * @param props.current - Whether this page is the one open.
 * @param props.onToggle - Called to fold or unfold it.
 * @param props.onOpen - Called with its id to open it.
 * @param props.children - The list of its subpages, while it shows.
 * @returns The list item.
 */
export const TreeRow = ({
  item,
  open,
  aligned,
  compact,
  current,
  onToggle,
  onOpen,
  children,
}: {
  item: TreeItem;
  open: boolean | null;
  aligned: boolean;
  compact: boolean;
  current: boolean;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  children?: ReactNode;
}) => {
  const name = item.title || "Untitled";
  return (
    <RowLink
      href={pageAddress(item.id)}
      icon={FileText}
      emoji={item.icon}
      label={name}
      quiet={item.title === ""}
      compact={compact}
      current={current}
      {...(compact ? {} : detailsOf(item))}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        onOpen(item.id);
      }}
      lead={
        aligned && (
          <FoldButton
            name={name}
            open={open}
            compact={compact}
            onToggle={() => onToggle(item.id)}
          />
        )
      }
    >
      {children}
    </RowLink>
  );
};
