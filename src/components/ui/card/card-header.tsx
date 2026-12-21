/**
 * @file The top of a card: a title, an optional line under it, and an optional action at the end, such
 * as a button or a chip.
 */

import type { ReactNode } from "react";

/**
 * Renders a card's header.
 * @param props - The component props.
 * @param props.title - The title.
 * @param props.description - A quieter line under it.
 * @param props.action - Something at the end of the row, such as a button.
 * @returns The header.
 */
export const CardHeader = ({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) => (
  <div className="mb-3 flex items-start justify-between gap-3">
    <div className="min-w-0">
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {description && <p className="text-muted-foreground text-[14px]">{description}</p>}
    </div>
    {action}
  </div>
);
