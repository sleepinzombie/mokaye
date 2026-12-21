/**
 * @file One row of a list: an icon or an emoji, a label with an optional line under it, and a value or an
 * action at the end. It is a list item, so put rows inside a `<ul>`. It is 48 px tall at least, so a row
 * is a full touch target on a phone.
 */

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Renders a row.
 * @param props - The component props.
 * @param props.icon - A Lucide icon before the label.
 * @param props.emoji - An emoji before the label, such as a page's icon; ignored when `icon` is given.
 * @param props.label - The main text.
 * @param props.description - A quieter line under it.
 * @param props.trailing - A value or an action at the end.
 * @returns The list item.
 * @example
 * <ul><Row label="Branch" trailing="main" /></ul>
 */
export const Row = ({
  icon: Icon,
  emoji,
  label,
  description,
  trailing,
}: {
  icon?: LucideIcon;
  emoji?: string;
  label: string;
  description?: string;
  trailing?: ReactNode;
}) => (
  <li className="flex min-h-12 items-center gap-3 py-2">
    {Icon ? (
      <Icon aria-hidden size={18} strokeWidth={1.75} className="text-muted-foreground shrink-0" />
    ) : (
      emoji && (
        <span aria-hidden className="w-[18px] shrink-0 text-center text-[16px]">
          {emoji}
        </span>
      )
    )}
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[15px]">{label}</span>
      {description && (
        <span className="text-muted-foreground block text-[13px]">{description}</span>
      )}
    </span>
    {trailing && <span className="text-muted-foreground shrink-0 text-[14px]">{trailing}</span>}
  </li>
);
