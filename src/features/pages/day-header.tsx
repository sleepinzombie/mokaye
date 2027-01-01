/**
 * @file What sits above a journal day's text: its date, the ways to other days, and any place where two devices
 * changed the same words.
 */

"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { Button } from "@/components/ui/button/button";
import { DateField } from "@/components/ui/date-field/date-field";
import { IconButton } from "@/components/ui/icon-button/icon-button";
import { addDays, dayFromValue, dayValue } from "@/lib/pages/journal";

/** The names of the controls that move between days. */
const LABELS = { previous: "Previous day", next: "Next day", date: "Go to a day" };

/** How to get to other days. */
export type DayMoves = {
  /** The day shown, as a date field holds it. */
  value: string;
  today: string;
  /** The control that was used to get here, which takes the focus so that it can be used again. */
  focus?: keyof typeof LABELS;
  onShow: (value: string, from?: keyof typeof LABELS) => void;
};

/**
 * Renders the heading.
 * @param props - The component props.
 * @param props.date - The day in words.
 * @param props.moves - How to get to other days.
 * @param props.children - What follows.
 * @returns The header.
 */
export const DayHeader = ({
  date,
  moves,
  children,
}: {
  date: string;
  moves: DayMoves;
  children?: ReactNode;
}) => {
  const { value, today, focus, onShow } = moves;
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focus) row.current?.querySelector<HTMLElement>(`[aria-label="${LABELS[focus]}"]`)?.focus();
  }, [focus]);

  /**
   * Shows the day beside this one.
   * @param by - `-1` for the day before, `1` for the day after.
   * @param from - The control that asked.
   */
  const step = (by: number, from: "previous" | "next"): void =>
    onShow(dayValue(addDays(dayFromValue(value)!, by)), from);

  return (
    <>
      <h2 className="text-[2.125rem] leading-[1.15] [font-weight:var(--theme-heading-weight)] tracking-[-0.02em] [font-family:var(--theme-display)]">
        {date}
      </h2>
      <div ref={row} className="mt-2 -ml-3 flex items-center gap-1">
        <IconButton
          icon={ChevronLeft}
          label={LABELS.previous}
          onClick={() => step(-1, "previous")}
        />
        <DateField label={LABELS.date} value={value} onPick={(next) => onShow(next, "date")} />
        <IconButton icon={ChevronRight} label={LABELS.next} onClick={() => step(1, "next")} />
        {value !== today && (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => onShow(today)}>
            Today
          </Button>
        )}
      </div>
      {children}
    </>
  );
};
