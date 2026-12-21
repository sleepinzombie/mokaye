/**
 * @file A surface that groups related content: the panel colour, a hairline and the panel's corner radius.
 * It draws no shadow of its own, because depth belongs to the layers that float, and it has no heading;
 * a `CardHeader` inside it adds one.
 */

import type { ReactNode } from "react";

/**
 * Renders a card.
 * @param props - The component props.
 * @param props.children - What the card holds.
 * @param props.className - Layout classes, such as a width, added last.
 * @returns The card.
 * @example
 * <Card><CardHeader title="Repository" /><p>example-user/notes</p></Card>
 */
export const Card = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div
    className={`bg-background border-border rounded-(--radius-panel) border p-4 sm:p-6 ${className ?? ""}`.trim()}
  >
    {children}
  </div>
);
