/**
 * @file One destination in the sidebar: an icon and a label, drawn as a link.
 */

import { AppLink } from "@/components/shell/app-link";
import type { NavItem } from "@/components/shell/nav-items";

/**
 * Renders one destination as a link, marked when it is the current page.
 * @param props - The component props.
 * @param props.item - The destination.
 * @param props.active - Whether it is the current page.
 * @param props.count - How many things wait there.
 * @returns The link.
 */
export const SidebarLink = ({
  item,
  active,
  count = 0,
}: {
  item: NavItem;
  active: boolean;
  count?: number;
}) => {
  const { label, href, icon: Icon } = item;
  return (
    <AppLink
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-8 items-center gap-2.5 rounded-md px-2 text-[14px] transition-colors duration-(--duration-fast) ${
        active
          ? "bg-primary-subtle text-primary font-medium"
          : "text-muted-foreground hover:bg-accent hover:text-foreground"
      }`}
    >
      <Icon size={16} strokeWidth={1.75} aria-hidden />
      {label}
      {count > 0 && <span className="ml-auto text-[12px] tabular-nums">{count}</span>}
    </AppLink>
  );
};
