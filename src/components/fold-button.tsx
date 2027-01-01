/**
 * @file What sits before a row of the tree: the button that folds a page's subpages, or the room it would take,
 * so the rows of one level line up.
 */

import { ChevronRight } from "lucide-react";

import { IconButton } from "@/components/ui/icon-button/icon-button";

/**
 * Renders the button or the space.
 * @param props - The component props.
 * @param props.name - The page's name, for the button's label.
 * @param props.open - Whether the subpages show, or `null` for a page without any.
 * @param props.compact - Whether to draw the small size of the sidebar.
 * @param props.onToggle - Called to fold or unfold.
 * @returns The button or the space.
 */
export const FoldButton = ({
  name,
  open,
  compact,
  onToggle,
}: {
  name: string;
  open: boolean | null;
  compact: boolean;
  onToggle: () => void;
}) =>
  open === null ? (
    <span aria-hidden className={`${compact ? "w-8" : "w-11"} shrink-0`} />
  ) : (
    <IconButton
      icon={ChevronRight}
      label={`Subpages of ${name}`}
      compact={compact}
      aria-expanded={open}
      className={open ? "[&_svg]:rotate-90" : undefined}
      onClick={onToggle}
    />
  );
