/**
 * @file A small rounded label, for a status, a kind or a count: "Private", "Overdue", "3". Its colour
 * comes from the theme's status tokens, never from a raw colour, and never carries meaning alone,
 * because the label says it in words too.
 */

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** How a chip is coloured: quiet, the brand colour, or one of the status colours. */
export type ChipTone = "neutral" | "accent" | "success" | "warning" | "danger";

const TONE_CLASSES: Record<ChipTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  accent: "bg-primary-subtle text-primary",
  success: "bg-muted text-success",
  warning: "bg-muted text-warning",
  danger: "bg-muted text-destructive",
};

/**
 * Renders a chip.
 * @param props - The component props.
 * @param props.tone - How it is coloured.
 * @param props.icon - An icon before the label.
 * @param props.children - The label.
 * @returns The chip.
 * @example
 * <Chip tone="success">Synced</Chip>
 */
export const Chip = ({
  tone = "neutral",
  icon: Icon,
  children,
}: {
  tone?: ChipTone;
  icon?: LucideIcon;
  children: ReactNode;
}) => (
  <span
    className={`inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap ${TONE_CLASSES[tone]}`}
  >
    {Icon && <Icon aria-hidden size={12} strokeWidth={2} />}
    {children}
  </span>
);
