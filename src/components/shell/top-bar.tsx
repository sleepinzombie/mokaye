/**
 * @file The bar across the top of a screen with three slots: where the owner is (a breadcrumb), how
 * the page is doing (a status) and what can be done with it (actions). A screen renders its own,
 * because what goes in the slots belongs to the screen.
 */

import type { ReactNode } from "react";

/**
 * Renders the top bar. The last breadcrumb is the page's heading and the earlier ones are the
 * places above it.
 * @param props - The component props.
 * @param props.breadcrumb - The path to this page, ending with its title.
 * @param props.status - A short line about the page, such as where it is saved.
 * @param props.actions - Buttons for what can be done with the page.
 * @returns The bar.
 * @example
 * <TopBar breadcrumb={["Settings"]} status="Saved on this device" />
 */
export const TopBar = ({
  breadcrumb,
  status,
  actions,
}: {
  breadcrumb: readonly string[];
  status?: string;
  actions?: ReactNode;
}) => {
  const title = breadcrumb.at(-1);
  const parents = breadcrumb.slice(0, -1);

  return (
    <header className="border-border flex h-12 shrink-0 items-center gap-3 border-b px-4">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-baseline gap-1.5">
        {parents.map((parent) => (
          <span
            key={parent}
            className="text-muted-foreground flex items-baseline gap-1.5 text-[14px]"
          >
            {parent}
            <span aria-hidden>/</span>
          </span>
        ))}
        <h1 className="truncate text-[15px] font-semibold tracking-tight">{title}</h1>
      </nav>
      {status && <span className="text-muted-foreground ml-1 truncate text-xs">{status}</span>}
      {actions && <div className="ml-auto flex items-center gap-1">{actions}</div>}
    </header>
  );
};
