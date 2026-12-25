/**
 * @file A link to a page on GitHub: it opens in a new tab and says so to a screen reader.
 */

import type { ReactNode } from "react";

const LINK = "text-primary underline-offset-2 hover:underline";

/**
 * Draws a link that opens GitHub in a new tab and says so to a screen reader.
 * @param props - The component props.
 * @param props.href - Where it leads.
 * @param props.className - Extra classes.
 * @param props.children - The link text.
 * @returns The link.
 */
export const GitHubLink = ({
  href,
  className = "",
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={`${LINK} ${className}`.trim()}
  >
    {children}
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
);
