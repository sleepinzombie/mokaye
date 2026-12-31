/**
 * @file The hook that reads, for the page's menu, where the open page sits and whether it is a favourite.
 */

"use client";

import { useEffect, useState } from "react";

import { readArrangement, type Arrangement } from "@/lib/pages/arrange";
import { flushSession, type PageSession } from "@/lib/pages/page-session";
import { favouriteState } from "@/lib/pages/set-favourite";
import { getDatabase } from "@/lib/store/db";

/**
 * Stores what is on screen and reads the page's place.
 * @param session - The open page.
 * @returns Its place, `null` until read or when the page is not stored, and whether it is a favourite, `null` when
 * that cannot be changed.
 */
export const usePagePlace = (session: PageSession) => {
  const [place, setPlace] = useState<Arrangement | null>(null);
  const [favourite, setFavourite] = useState<boolean | null>(null);

  useEffect(() => {
    // What is on screen is stored first, so the tree read here has it.
    void flushSession(session)
      .then(() => readArrangement(getDatabase(), session.path))
      .then(async (found) => {
        if (found) setFavourite(await favouriteState(getDatabase(), found.id));
        setPlace(found);
      });
  }, [session]);

  return { place, favourite };
};
