/**
 * @file The destinations the sidebar and the bottom bar link to. A destination appears here when it
 * has a route, so neither bar ever shows something that cannot be opened.
 */

import { Settings, SunMedium, type LucideIcon } from "lucide-react";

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
  { id: "today", label: "Today", href: "/", icon: SunMedium },
];

/** Settings, which the sidebar keeps apart from the destinations and the bottom bar puts last. */
export const SETTINGS_ITEM: NavItem = {
  id: "settings",
  label: "Settings",
  href: "/settings",
  icon: Settings,
};
