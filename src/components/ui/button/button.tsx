/**
 * @file The one button of the app. It has four variants, a few sizes, an optional icon, a busy state that
 * keeps the button's width, and an on state for toggles. Every button in the app is this component or one
 * built on it, so they look and behave the same; ESLint fails a raw `<button>` outside `components/ui`.
 */

import { Loader2, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import {
  buttonClasses,
  type ButtonAlign,
  type ButtonShape,
  type ButtonSize,
  type ButtonVariant,
} from "@/components/ui/button/button-classes";

export type ButtonProps = ComponentProps<"button"> & {
  /** What the button is for. Use `primary` once per screen at most. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  /** Where the content sits; `between` pushes it to the two ends across the full width. */
  align?: ButtonAlign;
  /** An icon before the label. */
  icon?: LucideIcon;
  /** Whether something is under way: the button shows a spinner, keeps its width and cannot be pressed. */
  busy?: boolean;
  /** For a toggle: whether it is on. Sets `aria-pressed` and fills the button with the brand colour. */
  pressed?: boolean;
};

/**
 * Renders a button. It is `type="button"` unless another type is given, so it never submits a form by
 * accident. `className` is for layout only, such as a width.
 * @param props - The component props, and every attribute of a `<button>`.
 * @param props.variant - What the button is for.
 * @param props.size - How big it is.
 * @param props.shape - Its corners.
 * @param props.align - Where the content sits.
 * @param props.icon - An icon before the label.
 * @param props.busy - Whether something is under way.
 * @param props.pressed - For a toggle, whether it is on.
 * @param props.className - Layout classes, added last.
 * @param props.type - The button's type.
 * @param props.disabled - Whether it cannot be pressed.
 * @param props.children - The label.
 * @returns The button.
 * @example
 * <Button variant="primary" icon={CloudDownload} busy={pulling} onClick={download}>Download</Button>
 */
export const Button = ({
  variant = "secondary",
  size = "md",
  shape = "rounded",
  align = "center",
  icon: Icon,
  busy = false,
  pressed,
  className,
  type = "button",
  disabled,
  children,
  ...rest
}: ButtonProps) => (
  <button
    type={type}
    disabled={disabled || busy}
    aria-busy={busy || undefined}
    aria-pressed={pressed}
    className={buttonClasses({ variant, size, shape, align, pressed: pressed === true, className })}
    {...rest}
  >
    {busy && <Loader2 aria-hidden size={16} className="absolute animate-spin" />}
    <span className={busy ? "inline-flex items-center gap-2 opacity-0" : "contents"}>
      {Icon && <Icon aria-hidden size={16} strokeWidth={1.75} className="shrink-0" />}
      {children}
    </span>
  </button>
);
