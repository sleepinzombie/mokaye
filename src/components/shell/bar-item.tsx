/**
 * @file One destination of the phone's bottom bar: an icon over a label, drawn as a link.
 */

import { AppLink } from "@/components/shell/app-link";
import type { NavItem } from "@/components/shell/nav-items";

/**
 * Renders one destination of the bottom bar.
 * @param props - The component props.
 * @param props.item - The destination.
 * @param props.active - Whether it is the current page.
 * @returns The link.
 */
export const BarItem = ({ item, active }: { item: NavItem; active: boolean }) => {
  const { label, href, icon: Icon } = item;
  return (
    <AppLink
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors duration-(--duration-fast) ${
        active ? "text-primary font-medium" : "text-muted-foreground"
      }`}
    >
      <Icon size={22} strokeWidth={1.75} aria-hidden />
      {label}
    </AppLink>
  );
};
