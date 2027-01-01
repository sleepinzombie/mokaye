/**
 * @file The screen of today's journal: looks the day up and opens it.
 */

"use client";

import { useEffect, useState } from "react";

import { OpenDay } from "@/features/pages/open-day";
import { preparePages } from "@/features/pages/prepare";
import type { FoundPage } from "@/features/pages/use-found-page";
import { dayInWords, openDay } from "@/lib/pages/journal";
import { getDatabase } from "@/lib/store/db";

/**
 * Looks today up and shows it.
 * @returns The screen, empty for the moment it takes to read the day.
 */
export const DayScreen = () => {
  const [day, setDay] = useState<{ page: FoundPage; date: string } | null>(null);

  useEffect(() => {
    let active = true;
    const today = new Date();
    void preparePages()
      .then(() => openDay(getDatabase(), today))
      .then((found) => {
        if (active) setDay({ page: { ...found, isNew: false }, date: dayInWords(today) });
      });
    return () => {
      active = false;
    };
  }, []);

  return day && <OpenDay page={day.page} date={day.date} />;
};
