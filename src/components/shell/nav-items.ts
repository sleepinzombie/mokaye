/**
 * @file The destinations of the app, shared by the laptop sidebar and the phone's bottom bar.
 */

import { Inbox, Library, Search, Settings, SunMedium, type LucideIcon } from "lucide-react";

/** One place the user can go from the shell. */
export type NavItem = {
  /** Stable key, also used for the test id. */
  id: string;
  /** Text shown under the icon on a phone and beside it on a laptop. */
  label: string;
  /** Where it leads. Items without a route yet are shown but cannot be opened. */
  href: string | null;
  icon: LucideIcon;
};

/** The destinations, in the order they appear. The capture button sits between the second and third on a phone. */
export const NAV_ITEMS: readonly NavItem[] = [
  { id: "today", label: "Today", href: "/", icon: SunMedium },
  { id: "search", label: "Search", href: null, icon: Search },
  { id: "inbox", label: "Inbox", href: null, icon: Inbox },
  { id: "library", label: "Library", href: null, icon: Library },
  { id: "settings", label: "Settings", href: "/settings", icon: Settings },
];
