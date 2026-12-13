/**
 * @file The phone's bottom bar: four destinations and a capture button in the middle. It is hidden
 * on wide screens, and while an on-screen keyboard is open so it never sits above the keyboard.
 */

"use client";

import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";

import { BarItem } from "@/components/shell/bar-item";
import { NAV_ITEMS } from "@/components/shell/nav-items";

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
