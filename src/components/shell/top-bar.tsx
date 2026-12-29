/**
 * @file The bar across the top of a screen with three slots: where the owner is (a breadcrumb), how
 * the page is doing (a status) and what can be done with it (actions). A screen renders its own,
 * because what goes in the slots belongs to the screen.
 */

import type { ReactNode } from "react";

import { Breadcrumb } from "@/components/shell/breadcrumb";
import { SyncIndicator } from "@/components/shell/sync-indicator";

/**
 * Renders the top bar. The last breadcrumb is the page's heading and the earlier ones are the
 * places above it.
 * @param props - The component props.
 * @param props.breadcrumb - The path to this page, ending with its title.
 * @param props.back - The address of the place above this page. It makes that place a link, and on a phone the
 * bar shows only that link and leaves the title to the screen, which must show it at the top.
 * @param props.status - A short line about the page, such as where it is saved.
 * @param props.wideStatus - Whether a phone leaves that line out, because a button beside it says the same.
 * @param props.actions - Buttons for what can be done with the page.
 * @returns The bar.
 * @example
 * <TopBar breadcrumb={["Settings"]} status="Saved on this device" />
 */
export const TopBar = ({
  breadcrumb,
  back,
  status,
  wideStatus = false,
  actions,
}: {
  breadcrumb: readonly string[];
  back?: string;
  status?: string;
  wideStatus?: boolean;
  actions?: ReactNode;
}) => (
  <header className="border-border flex h-12 shrink-0 items-center gap-3 border-b px-4">
    <Breadcrumb breadcrumb={breadcrumb} back={back} />
    {status && (
      <span
        className={`text-muted-foreground ml-1 truncate text-xs ${wideStatus ? "max-lg:hidden" : ""}`}
      >
        {status}
      </span>
    )}
    <div className="ml-auto flex items-center gap-1">
      {actions}
      <SyncIndicator />
    </div>
  </header>
);
