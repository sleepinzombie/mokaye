/**
 * @file A square button that holds only an icon. Its accessible name is required, because an icon alone
 * says nothing to a screen reader, and it is shown as a tooltip too, so a mouse user can read it. It can
 * be a toggle, and it can be round, as the capture button is.
 */

import type { LucideIcon } from "lucide-react";

import { Button, type ButtonProps } from "@/components/ui/button/button";

export type IconButtonProps = Omit<ButtonProps, "children" | "icon" | "size" | "aria-label"> & {
  icon: LucideIcon;
  /** What the button does, in words. It is the button's name for assistive technology and its tooltip. */
  label: string;
  /** The compact size (32 px) for a dense toolbar; the default is a full touch target (44 px). */
  compact?: boolean;
};

/**
 * Renders an icon button.
 * @param props - The component props, and the attributes of a `<button>`.
 * @param props.icon - The icon.
 * @param props.label - The button's name and tooltip.
 * @param props.compact - Whether to use the compact size.
 * @param props.variant - What the button is for; `ghost` unless given.
 * @returns The button.
 * @example
 * <IconButton icon={Plus} label="Capture" variant="primary" shape="round" />
 */
export const IconButton = ({
  icon,
  label,
  compact = false,
  variant = "ghost",
  ...rest
}: IconButtonProps) => (
  <Button
    variant={variant}
    size={compact ? "square-sm" : "square"}
    icon={icon}
    aria-label={label}
    title={label}
    {...rest}
  />
);
