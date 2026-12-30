/**
 * @file One line of a list that opens something: an icon or an emoji, a label and a quiet value at the end. The
 * whole line is the link, so it is easy to tap.
 */

import type { LucideIcon } from "lucide-react";
import type { MouseEventHandler } from "react";

import { Chip, type ChipTone } from "@/components/ui/chip/chip";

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
}) => (
  <li>
    <a
      href={href}
      onClick={onClick}
      className="hover:bg-accent flex min-h-12 items-center gap-3 rounded-md px-3 py-2 transition-colors duration-(--duration-fast)"
    >
      {emoji ? (
        <span aria-hidden className="w-[18px] shrink-0 text-center text-[16px]">
          {emoji}
        </span>
      ) : (
        <Icon aria-hidden size={18} strokeWidth={1.75} className="text-muted-foreground shrink-0" />
      )}
      <span
        className={`min-w-0 flex-1 truncate text-[15px] ${quiet ? "text-muted-foreground" : ""}`}
      >
        {label}
      </span>
      {badge && <Chip tone={badgeTone}>{badge}</Chip>}
      {trailing && <span className="text-muted-foreground shrink-0 text-[13px]">{trailing}</span>}
    </a>
  </li>
);
