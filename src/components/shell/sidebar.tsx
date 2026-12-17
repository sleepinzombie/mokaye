/**
 * @file The laptop sidebar: the wordmark and the destinations. It is hidden below the `lg`
 * breakpoint, where the bottom bar takes over.
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NAV_ITEMS } from "@/components/shell/nav-items";
import { useAuth } from "@/hooks/use-auth";

/**
 * Renders the sidebar for wide screens.
 * @returns The sidebar element.
 */
export const Sidebar = () => {
  const pathname = usePathname();
  const auth = useAuth();

  return (
    <aside className="bg-surface border-border hidden w-62 shrink-0 flex-col gap-1 border-r px-3 py-4 lg:flex">
      <div className="px-2 pb-3 text-[15px] font-semibold tracking-tight">Mokaye</div>
      <nav className="flex flex-col gap-0.5" aria-label="Main">
        {NAV_ITEMS.map(({ id, label, href, icon: Icon }) => {
          const active = href !== null && pathname === href;
          const classes = `flex h-8 items-center gap-2.5 rounded-md px-2 text-[14px] ${
            active ? "bg-primary-subtle text-primary font-medium" : "text-muted-foreground"
          } ${href === null ? "cursor-not-allowed opacity-50" : "hover:bg-accent"}`;
          return href === null ? (
            <span key={id} className={classes} aria-disabled="true">
              <Icon size={16} strokeWidth={1.75} aria-hidden />
              {label}
            </span>
          ) : (
            <Link
              key={id}
              href={href}
              className={classes}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={16} strokeWidth={1.75} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
      {auth.status === "signed-in" && (
        <p className="text-muted-foreground mt-auto truncate px-2 text-[13px]">{auth.login}</p>
      )}
    </aside>
  );
};
