/**
 * @file A link that looks like a button, for going somewhere rather than doing something. It is a plain
 * `<a>`, so it loads the page from the server, which is what the sign-in route needs, and it can open
 * in a new tab. It shares its look with `Button` through `button-classes.ts`.
 */

import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import {
  buttonClasses,
  type ButtonSize,
  type ButtonVariant,
} from "@/components/ui/button/button-classes";

export type ButtonLinkProps = ComponentProps<"a"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  /** Opens the address in a new tab, without giving that page access to this one, and says so to a screen reader. */
  external?: boolean;
};

/**
 * Renders a link that looks like a button.
 * @param props - The component props, and every attribute of an `<a>`, including `href`.
 * @param props.variant - What the link is for.
 * @param props.size - How big it is.
 * @param props.icon - An icon before the label.
 * @param props.external - Whether to open the address in a new tab.
 * @param props.className - Layout classes, added last.
 * @param props.children - The label.
 * @returns The link.
 * @example
 * <ButtonLink href="/auth/login" variant="primary">Sign in with GitHub</ButtonLink>
 */
export const ButtonLink = ({
  variant = "secondary",
  size = "md",
  icon: Icon,
  external = false,
  className,
  children,
  ...rest
}: ButtonLinkProps) => (
  <a
    className={buttonClasses({ variant, size, shape: "rounded", pressed: false, className })}
    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    {...rest}
  >
    {Icon && <Icon aria-hidden size={16} strokeWidth={1.75} />}
    {children}
    {external && <span className="sr-only"> (opens in a new tab)</span>}
  </a>
);
