/**
 * @file What a button looks like, as data: the classes for each variant, size and shape. `Button` and
 * `ButtonLink` both build their classes here, so a link styled as a button and a real button cannot
 * drift apart. Colours come only from the theme tokens, and the transition from the motion tokens.
 */

/** What a button is for: the one main action, a quieter one, a toolbar button, or a dangerous one. */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";

/**
 * How big a button is. `md` is a full touch target (44 px) and `sm` a compact one. `glyph` is a
 * button holding a short text or symbol, such as a toolbar's "B", and `square` and `square-sm` are
 * the equal-sided sizes an icon button uses.
 */
export type ButtonSize = "md" | "sm" | "glyph" | "square" | "square-sm";

/** The corners: most buttons are rounded rectangles, and the capture button is a circle. */
export type ButtonShape = "rounded" | "round";

/**
 * Where the content sits: together in the middle, pushed to the two ends across the full width, or at the start of
 * the full width, as in a menu.
 */
export type ButtonAlign = "center" | "between" | "start";

/** What every button has: its layout, its transition and how it looks when it cannot be used. */
const BASE =
  "relative inline-flex shrink-0 items-center gap-2 font-medium whitespace-nowrap transition-colors duration-(--duration-fast) ease-(--ease-standard) disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  secondary: "border-border text-foreground hover:bg-accent border",
  ghost: "text-foreground hover:bg-accent",
  destructive: "border-border text-destructive hover:bg-accent border",
};

/** What a button that is switched on looks like, whatever its variant: the brand colour, filled. */
const PRESSED_CLASSES = "bg-primary text-primary-foreground hover:bg-primary-hover";

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "h-11 px-5 text-[15px]",
  sm: "h-9 px-3 text-[14px]",
  glyph: "h-11 min-w-11 px-2.5 text-[15px]",
  square: "size-11",
  "square-sm": "size-8",
};

const ALIGN_CLASSES: Record<ButtonAlign, string> = {
  center: "justify-center",
  between: "w-full justify-between",
  start: "w-full justify-start",
};

const SHAPE_CLASSES: Record<ButtonShape, string> = {
  rounded: "rounded-md",
  round: "rounded-full",
};

/**
 * Builds the classes of a button.
 * @param options - What the button is like.
 * @param options.variant - What it is for.
 * @param options.size - How big it is.
 * @param options.shape - Its corners.
 * @param options.align - Where its content sits.
 * @param options.pressed - Whether it is a toggle that is switched on.
 * @param options.className - Layout only, such as a width, added last.
 * @returns The classes, joined.
 * @example
 * buttonClasses({ variant: "primary", size: "md", shape: "rounded", pressed: false });
 */
export const buttonClasses = ({
  variant,
  size,
  shape,
  align = "center",
  pressed,
  className,
}: {
  variant: ButtonVariant;
  size: ButtonSize;
  shape: ButtonShape;
  align?: ButtonAlign;
  pressed: boolean;
  className?: string;
}): string =>
  [
    BASE,
    SHAPE_CLASSES[shape],
    ALIGN_CLASSES[align],
    SIZE_CLASSES[size],
    pressed ? PRESSED_CLASSES : VARIANT_CLASSES[variant],
    className,
  ]
    .filter(Boolean)
    .join(" ");
