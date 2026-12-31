/**
 * @file The way into the Trash, under the list of pages.
 */

import { Trash2 } from "lucide-react";

import { AppLink } from "@/components/shell/app-link";
import { TRASH_ADDRESS } from "@/lib/pages/address";

/**
 * Renders the link.
 * @param props - The component props.
 * @param props.count - How many pages are in the Trash.
 * @param props.compact - Whether to draw the small row of the sidebar.
 * @returns The link.
 */
export const TrashLink = ({ count, compact = false }: { count: number; compact?: boolean }) => (
  <AppLink
    href={TRASH_ADDRESS}
    className={`text-muted-foreground hover:bg-accent mx-auto flex max-w-(--content-max) items-center gap-3 rounded-md ${compact ? "mt-2 h-8 px-2 text-[14px]" : "mt-4 min-h-12 px-3 text-[15px]"}`}
  >
    <Trash2 aria-hidden size={18} strokeWidth={1.75} />
    Trash ({count})
  </AppLink>
);
