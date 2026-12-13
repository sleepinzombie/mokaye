/**
 * @file One destination of the phone's bottom bar: an icon over a label, drawn as a link, or as a
 * disabled stand-in for a destination that has no route yet.
 */

import Link from "next/link";

import type { NavItem } from "@/components/shell/nav-items";

/**
 * Renders one destination of the bar.
 * @param props - The component props.
 * @param props.item - The destination to draw.
 * @param props.active - Whether it is the current screen.
 * @returns A link, or a disabled stand-in for a destination without a route yet.
 */
export const BarItem = ({ item, active }: { item: NavItem; active: boolean }) => {
  const { label, href, icon: Icon } = item;
  const classes = `flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${
    active ? "text-primary font-medium" : "text-muted-foreground"
  } ${href === null ? "opacity-50" : ""}`;
  const content = (
    <>
      <Icon size={22} strokeWidth={1.75} aria-hidden />
      {label}
    </>
  );
  return href === null ? (
    <span className={classes} aria-disabled="true">
      {content}
    </span>
  ) : (
    <Link href={href} className={classes} aria-current={active ? "page" : undefined}>
      {content}
    </Link>
  );
};
