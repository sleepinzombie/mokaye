/**
 * @file The phone's bottom bar with the destinations. It is hidden on wide screens, and while an
 * on-screen keyboard is open so it never sits above the keyboard.
 */

"use client";

import { usePathname } from "next/navigation";

import { BarItem } from "@/components/shell/bar-item";
import { isCurrent, NAV_ITEMS, SETTINGS_ITEM } from "@/components/shell/nav-items";

/**
 * Renders the bottom bar.
 * @returns The bar.
 */
export const BottomBar = () => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="bg-canvas border-border flex shrink-0 items-stretch border-t px-2 pb-[env(safe-area-inset-bottom)] lg:hidden in-data-[keyboard=open]:hidden"
    >
      {[...NAV_ITEMS, SETTINGS_ITEM].map((item) => (
        <BarItem key={item.id} item={item} active={isCurrent(item, pathname)} />
      ))}
    </nav>
  );
};
