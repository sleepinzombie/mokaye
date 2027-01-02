/**
 * @file The phone's bottom bar with the destinations. It is hidden on wide screens, and while an
 * on-screen keyboard is open so it never sits above the keyboard.
 */

"use client";

import { usePathname } from "next/navigation";

import { BarItem } from "@/components/shell/bar-item";
import { BarCapture } from "@/components/shell/bar-capture";
import { isCurrent, NAV_ITEMS, SETTINGS_ITEM } from "@/components/shell/nav-items";
import { useInboxCount } from "@/hooks/use-inbox-count";

/**
 * Renders the bottom bar.
 * @returns The bar.
 */
export const BottomBar = () => {
  const pathname = usePathname();
  const waiting = useInboxCount();

  return (
    <nav
      aria-label="Main"
      className="bg-canvas border-border flex shrink-0 items-stretch border-t px-2 pb-[env(safe-area-inset-bottom)] lg:hidden in-data-[keyboard=open]:hidden"
    >
      {/* Two halves of the same width keep the capture button in the middle. */}
      <div className="flex flex-1 basis-0">
        {NAV_ITEMS.slice(0, 2).map((item) => (
          <BarItem
            key={item.id}
            item={item}
            active={isCurrent(item, pathname)}
            count={item.id === "inbox" ? waiting : 0}
          />
        ))}
      </div>
      <BarCapture />
      <div className="flex flex-1 basis-0">
        {NAV_ITEMS.slice(2).map((item) => (
          <BarItem key={item.id} item={item} active={isCurrent(item, pathname)} />
        ))}
        <BarItem item={SETTINGS_ITEM} active={isCurrent(SETTINGS_ITEM, pathname)} />
      </div>
    </nav>
  );
};
