/**
 * @file What sits above a journal day's text: its date, and any place where two devices changed the same words.
 */

import type { ReactNode } from "react";

/**
 * Renders the heading.
 * @param props - The component props.
 * @param props.date - The day in words.
 * @param props.children - What follows the date.
 * @returns The header.
 */
export const DayHeader = ({ date, children }: { date: string; children?: ReactNode }) => (
  <>
    <h2 className="text-[2.125rem] leading-[1.15] [font-weight:var(--theme-heading-weight)] tracking-[-0.02em] [font-family:var(--theme-display)]">
      {date}
    </h2>
    {children}
  </>
);
