/**
 * @file The screen of the journal: the day the address asks for, or today, with the ways to other days.
 */

"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import type { DayMoves } from "@/features/pages/day-header";
import { OpenDay } from "@/features/pages/open-day";
import { preparePages } from "@/features/pages/prepare";
import type { FoundPage } from "@/features/pages/use-found-page";
import { useToday } from "@/features/pages/use-today";
import { dayAddress, goTo, TODAY_ADDRESS } from "@/lib/pages/address";
import { dayFromValue, dayInWords, openDay } from "@/lib/pages/journal";
import { getDatabase } from "@/lib/store/db";

/**
 * Looks up the day asked for and shows it.
 * @returns The screen, empty for the moment it takes to read the first day.
 */
export const DayScreen = () => {
  const today = useToday();
  const asked = useSearchParams().get("date") ?? "";
  const value = dayFromValue(asked) ? asked : today;
  const [day, setDay] = useState<{ page: FoundPage; value: string } | null>(null);
  // The control last used to move. The next day's screen is new, and gives it the focus back.
  const [focus, setFocus] = useState<DayMoves["focus"]>();

  useEffect(() => {
    let active = true;
    void preparePages()
      .then(() => openDay(getDatabase(), dayFromValue(value)!))
      .then((found) => {
        if (active) setDay({ page: { ...found, isNew: false }, value });
      });
    return () => {
      active = false;
    };
  }, [value]);

  if (!day) return null;

  /**
   * Shows another day.
   * @param next - The day.
   * @param from - The control that asked.
   */
  const show = (next: string, from?: DayMoves["focus"]): void => {
    setFocus(from);
    goTo(next === today ? TODAY_ADDRESS : dayAddress(next));
  };
  return (
    <OpenDay
      key={day.page.path}
      page={day.page}
      date={dayInWords(dayFromValue(day.value)!)}
      title={day.value === today ? "Today" : "Journal"}
      moves={{ value: day.value, today, focus, onShow: show }}
    />
  );
};
