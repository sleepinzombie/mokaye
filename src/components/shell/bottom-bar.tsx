/**
 * @file The phone's bottom bar: four destinations and a capture button in the middle. It is hidden
 * on wide screens, and while an on-screen keyboard is open so it never sits above the keyboard.
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";

import { NAV_ITEMS, type NavItem } from "@/components/shell/nav-items";

/**
 * Renders one destination of the bar.
 * @param props - The component props.
 * @param props.item - The destination to draw.
 * @param props.active - Whether it is the current screen.
 * @returns A link, or a disabled stand-in for a destination without a route yet.
 */
const BarItem = ({ item, active }: { item: NavItem; active: boolean }) => {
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

/**
 * Renders the bottom bar for phones.
 * @returns The bar element.
 */
export const BottomBar = () => {
  const pathname = usePathname();
  const [first, second, ...rest] = NAV_ITEMS;

  return (
    <nav
      aria-label="Main"
      className="bg-surface border-border flex shrink-0 items-stretch border-t px-2 pb-[env(safe-area-inset-bottom)] lg:hidden in-data-[keyboard=open]:hidden"
    >
      {first && <BarItem item={first} active={first.href === pathname} />}
      {second && <BarItem item={second} active={second.href === pathname} />}
      <span className="flex flex-1 items-center justify-center">
        <button
          type="button"
          aria-label="Capture"
          disabled
          className="bg-primary text-primary-foreground flex size-11 items-center justify-center rounded-full opacity-50"
        >
          <Plus size={22} strokeWidth={2} aria-hidden />
        </button>
      </span>
      {rest.map((item) => (
        <BarItem key={item.id} item={item} active={item.href === pathname} />
      ))}
    </nav>
  );
};
