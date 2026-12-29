/**
 * @file A link between screens of the app. From one address of the pages screen to another it only changes the
 * address, so it is instant and works offline; to anywhere else it is an ordinary Next.js link.
 */

"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";

import { goTo, isPagesAddress, isPlainClick } from "@/lib/pages/address";

/**
 * Renders the link.
 * @param props - The component props, and every attribute of a link.
 * @param props.href - The address it leads to.
 * @param props.onClick - Called first when it is pressed.
 * @returns The link.
 */
export const AppLink = ({
  href,
  onClick,
  ...rest
}: ComponentProps<typeof Link> & { href: string }) => {
  /**
   * Handles a plain click between two addresses of the pages screen.
   * @param event - The click.
   */
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    const [target = ""] = href.split("?");
    if (!isPlainClick(event) || !isPagesAddress(target)) return;
    if (!isPagesAddress(window.location.pathname)) return;
    event.preventDefault();
    goTo(href);
  };
  return <Link href={href} onClick={handleClick} {...rest} />;
};
