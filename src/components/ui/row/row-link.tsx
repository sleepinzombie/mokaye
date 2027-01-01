/**
 * @file One line of a list that opens something: an icon or an emoji, a label and a quiet value at the end. The
 * whole line is the link, so it is easy to tap.
 */

import type { LucideIcon } from "lucide-react";
import type { MouseEventHandler, ReactNode } from "react";

import { Chip, type ChipTone } from "@/components/ui/chip/chip";

/**
 * Gives the link's classes.
 * @param compact - Whether it is a small row.
 * @param current - Whether it leads to what is on screen.
 * @param led - Whether a control sits before it, which takes the room of the padding on that side.
 * @returns The classes.
 */
const linkClasses = (compact: boolean, current: boolean, led: boolean): string =>
  [
    "flex min-w-0 flex-1 items-center rounded-md transition-colors duration-(--duration-fast)",
    compact ? "h-8 gap-2 px-2 text-[14px]" : "min-h-12 gap-3 py-2 pr-3 text-[15px]",
    compact ? "" : led ? "pl-1" : "pl-3",
    current ? "bg-primary-subtle text-primary font-medium" : "hover:bg-accent",
  ].join(" ");

/**
 * Renders a row that is a link.
 * @param props - The component props.
 * @param props.href - Where it leads.
 * @param props.icon - The icon shown when there is no emoji.
 * @param props.emoji - An emoji before the label, such as a page's icon.
 * @param props.label - The main text.
 * @param props.quiet - Whether to draw the label in the quieter colour, for a stand-in such as "Untitled".
 * @param props.trailing - A short text at the end.
 * @param props.badge - A short state, such as "Not published", before it.
 * @param props.badgeTone - How the state is coloured.
 * @param props.onClick - Called when it is followed, for a screen that opens it without loading a page.
 * @param props.lead - A control before the link, such as the button that folds a branch.
 * @param props.compact - Whether to draw a small row, as in a sidebar.
 * @param props.current - Whether it leads to what is on screen.
 * @param props.children - What sits under the row, such as the rows of its branch.
 * @returns The list item.
 * @example
 * <ul><RowLink href="/page?id=k3f9x2a7qd" icon={FileText} label="Launch plan" trailing="Today" /></ul>
 */
export const RowLink = ({
  href,
  icon: Icon,
  emoji,
  label,
  quiet = false,
  trailing,
  badge,
  badgeTone = "accent",
  onClick,
  lead,
  compact = false,
  current = false,
  children,
}: {
  href: string;
  icon: LucideIcon;
  emoji?: string | null;
  label: string;
  quiet?: boolean;
  trailing?: string;
  badge?: string;
  badgeTone?: ChipTone;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  lead?: ReactNode;
  compact?: boolean;
  current?: boolean;
  children?: ReactNode;
}) => (
  <li>
    <div className="flex items-center">
      {lead}
      <a
        href={href}
        onClick={onClick}
        aria-current={current ? "page" : undefined}
        className={linkClasses(compact, current, Boolean(lead))}
      >
        {emoji ? (
          <span aria-hidden className="w-[18px] shrink-0 text-center text-[16px]">
            {emoji}
          </span>
        ) : (
          <Icon
            aria-hidden
            size={18}
            strokeWidth={1.75}
            className="text-muted-foreground shrink-0"
          />
        )}
        <span className={`min-w-0 flex-1 truncate ${quiet ? "text-muted-foreground" : ""}`}>
          {label}
        </span>
        {badge && <Chip tone={badgeTone}>{badge}</Chip>}
        {trailing && <span className="text-muted-foreground shrink-0 text-[13px]">{trailing}</span>}
      </a>
    </div>
    {children}
  </li>
);
