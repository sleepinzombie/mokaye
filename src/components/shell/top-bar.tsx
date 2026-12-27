/**
 * @file The bar across the top of a screen with three slots: where the owner is (a breadcrumb), how
 * the page is doing (a status) and what can be done with it (actions). A screen renders its own,
 * because what goes in the slots belongs to the screen.
 */

import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

import { AppLink } from "@/components/shell/app-link";

/**
 * Renders the top bar. The last breadcrumb is the page's heading and the earlier ones are the
 * places above it.
 * @param props - The component props.
 * @param props.breadcrumb - The path to this page, ending with its title.
 * @param props.back - The address of the place above this page. It makes that place a link, and on a phone the
 * bar shows only that link and leaves the title to the screen, which must show it at the top.
 * @param props.status - A short line about the page, such as where it is saved.
 * @param props.actions - Buttons for what can be done with the page.
 * @returns The bar.
 * @example
 * <TopBar breadcrumb={["Settings"]} status="Saved on this device" />
 */
export const TopBar = ({
  breadcrumb,
  back,
  status,
  actions,
}: {
  breadcrumb: readonly string[];
  back?: string;
  status?: string;
  actions?: ReactNode;
}) => {
  const title = breadcrumb.at(-1);
  const parents = breadcrumb.slice(0, -1);

  return (
    <header className="border-border flex h-12 shrink-0 items-center gap-3 border-b px-4">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-baseline gap-1.5">
        {back && (
          <AppLink
            href={back}
            className="text-muted-foreground hover:text-foreground -ml-2 flex min-h-11 items-center gap-1 px-2 text-[14px] lg:hidden"
          >
            <ChevronLeft aria-hidden size={18} strokeWidth={1.75} />
            {parents.at(-1)}
          </AppLink>
        )}
        {parents.map((parent, index) => (
          <span
            key={parent}
            className={`text-muted-foreground items-baseline gap-1.5 text-[14px] ${back ? "hidden lg:flex" : "flex"}`}
          >
            {back && index === parents.length - 1 ? (
              <AppLink href={back} className="hover:text-foreground">
                {parent}
              </AppLink>
            ) : (
              parent
            )}
            <span aria-hidden>/</span>
          </span>
        ))}
        <h1
          className={`truncate text-[15px] font-semibold tracking-tight ${back ? "max-lg:sr-only" : ""}`}
        >
          {title}
        </h1>
      </nav>
      {status && <span className="text-muted-foreground ml-1 truncate text-xs">{status}</span>}
      {actions && <div className="ml-auto flex items-center gap-1">{actions}</div>}
    </header>
  );
};
