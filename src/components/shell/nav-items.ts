/**
 * @file The destinations the sidebar and the bottom bar link to. A destination appears here when it
 * has a route, so neither bar ever shows something that cannot be opened.
 */

import { FileText, Settings, type LucideIcon } from "lucide-react";

import { isPagesAddress, LIST_ADDRESS } from "@/lib/pages/address";

/** One destination in the sidebar and the bottom bar. */
export type NavItem = {
  /** Stable key. */
  id: string;
  /** Text shown under the icon on a phone and beside it on a laptop. */
  label: string;
  /** Where it leads. */
  href: string;
  icon: LucideIcon;
};

/** The places the owner works in, in order. */
export const NAV_ITEMS: readonly NavItem[] = [
  { id: "pages", label: "Pages", href: LIST_ADDRESS, icon: FileText },
];

/** Settings, which the sidebar keeps apart from the destinations and the bottom bar puts last. */
export const SETTINGS_ITEM: NavItem = {
  id: "settings",
  label: "Settings",
  href: "/settings",
  icon: Settings,
};

/**
 * Tells whether a destination is where the owner is. A page belongs to the list of pages.
 * @param item - The destination.
 * @param pathname - The path of the current address.
 * @returns Whether to mark it.
 */
export const isCurrent = (item: NavItem, pathname: string): boolean =>
  item.href === LIST_ADDRESS ? isPagesAddress(pathname) : item.href === pathname;
