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
 * @param props.count - How many things wait there.
 * @returns The link.
 */
export const BarItem = ({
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
      className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors duration-(--duration-fast) ${
        active ? "text-primary font-medium" : "text-muted-foreground"
      }`}
    >
      <span className="relative">
        <Icon size={22} strokeWidth={1.75} aria-hidden />
        {count > 0 && (
          <span
            aria-hidden
            className="bg-primary text-primary-foreground absolute -top-1 left-3.5 min-w-4 rounded-full px-1 text-center text-[10px] leading-4 font-semibold"
          >
            {count}
          </span>
        )}
      </span>
      {label}
      {count > 0 && <span className="sr-only">, {count}</span>}
    </AppLink>
  );
};
