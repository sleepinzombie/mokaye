/**
 * @file The sidebar shown from the `lg` breakpoint: the wordmark, the destinations, Settings and the
 * signed-in account. It sits on the canvas, beside the raised panel that holds the screen.
 */

"use client";

import { usePathname } from "next/navigation";

import { SidebarCapture } from "@/components/shell/sidebar-capture";
import { LazySidebarTree } from "@/components/shell/lazy-sidebar-tree";
import { isCurrent, NAV_ITEMS, SETTINGS_ITEM } from "@/components/shell/nav-items";
import { SidebarLink } from "@/components/shell/sidebar-link";
import { Avatar } from "@/components/ui/avatar/avatar";
import { useAuth } from "@/hooks/use-auth";
import { useInboxCount } from "@/hooks/use-inbox-count";

/**
 * Renders the sidebar.
 * @returns The sidebar.
 */
export const Sidebar = () => {
  const pathname = usePathname();
  const auth = useAuth();
  const waiting = useInboxCount();

  return (
    <aside className="hidden w-60 shrink-0 flex-col gap-1 px-3 py-4 lg:flex">
      <div className="px-2 pb-3 text-[15px] font-semibold tracking-tight">Mokaye</div>
      <SidebarCapture />
      <nav className="flex min-h-0 flex-1 flex-col gap-0.5" aria-label="Main">
        {NAV_ITEMS.map((item) => (
          <SidebarLink
            key={item.id}
            item={item}
            active={isCurrent(item, pathname)}
            count={item.id === "inbox" ? waiting : 0}
          />
        ))}
        <LazySidebarTree />
        <div className="mt-auto">
          <SidebarLink item={SETTINGS_ITEM} active={isCurrent(SETTINGS_ITEM, pathname)} />
        </div>
      </nav>
      {auth.status === "signed-in" && (
        <div className="mt-2 flex items-center gap-2.5 px-2 py-1.5">
          <Avatar name={auth.login} />
          <span className="text-muted-foreground truncate text-[13px]">{auth.login}</span>
        </div>
      )}
    </aside>
  );
};
