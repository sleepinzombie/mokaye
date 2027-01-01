/**
 * @file The hook that knows which day it is and moves on with it. It does not move on while someone is typing, and does
 * once the text is left, the app is put away or it is come back to.
 */

"use client";

import { useEffect, useState } from "react";

import { typingIn } from "@/features/pages/typing";
import { dayValue } from "@/lib/pages/journal";

/**
 * Says how long it is until the next day starts.
 * @param now - The time.
 * @returns The milliseconds to midnight.
 */
const untilMidnight = (now: Date): number =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();

/**
 * Follows the date.
 * @returns Today, as a date field holds it.
 */
export const useToday = (): string => {
  const [today, setToday] = useState(() => dayValue(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    /**
     * Takes today's date.
     */
    const move = (): void => setToday(dayValue(new Date()));
    /**
     * Takes today's date unless someone is typing.
     */
    const check = (): void => {
      if (!typingIn(document.body)) move();
    };
    /**
     * Looks again once the focus has landed where it is going.
     */
    const left = (): void => void setTimeout(check, 0);
    /**
     * Waits for the next midnight, and then for the one after it.
     */
    const wait = (): void => {
      timer = setTimeout(
        () => {
          check();
          wait();
        },
        // A little past midnight, because a timer can fire just before its time.
        untilMidnight(new Date()) + 100,
      );
    };
    wait();
    // A timer does not run while a device sleeps, so the date is read again on coming and going.
    document.addEventListener("visibilitychange", move);
    document.addEventListener("focusout", left);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", move);
      document.removeEventListener("focusout", left);
    };
  }, []);

  return today;
};
