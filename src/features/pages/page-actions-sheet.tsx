/**
 * @file The page's menu, open in its sheet: its actions, or the list to move it to, and what each does. It is loaded
 * when the menu is first opened.
 */

"use client";

import { useEffect, useState } from "react";

import { Sheet } from "@/components/ui/sheet/sheet";
import { startDraft } from "@/features/pages/draft";
import { MovePicker } from "@/features/pages/move-picker";
import { PageMenu } from "@/features/pages/page-menu";
import { goTo, pageAddress } from "@/lib/pages/address";
import { readArrangement, writeOrders, type Arrangement } from "@/lib/pages/arrange";
import { readFrontMatter } from "@/lib/pages/front-matter";
import { flushSession, sessionText, setInPage, type PageSession } from "@/lib/pages/page-session";
import { reorder } from "@/lib/pages/place";
import { getDatabase } from "@/lib/store/db";

/**
 * Moves the open page one place among its siblings, giving keys to the others that need one.
 * @param session - The open page.
 * @param place - Where it is.
 * @param by - `-1` for up, `1` for down.
 */
const step = async (session: PageSession, place: Arrangement, by: -1 | 1): Promise<void> => {
  const keys = reorder(place, by);
  const own = keys.get(place.id);
  keys.delete(place.id);
  const others = new Map(
    place.siblings.flatMap(({ id, path }) => (keys.has(id) ? [[path, keys.get(id)!]] : [])),
  );
  if (own !== undefined) setInPage(session, "order", own);
  await writeOrders(getDatabase(), others);
  await flushSession(session);
};

/**
 * Puts the open page under another, or at the top level. It takes its place among the pages there by age.
 * @param session - The open page.
 * @param parent - The new parent's id, or an empty string.
 */
const move = async (session: PageSession, parent: string): Promise<void> => {
  setInPage(session, "parent", parent);
  setInPage(session, "order", "");
  await flushSession(session);
};

/**
 * Renders the sheet.
 * @param props - The component props.
 * @param props.session - The open page.
 * @param props.source - Whether the plain Markdown is on screen.
 * @param props.onToggleSource - Called to switch between the editor and the Markdown.
 * @param props.onClose - Called when the menu is done with.
 * @returns The sheet, with the page's place filled in once it is read.
 */
export const PageActionsSheet = ({
  session,
  source,
  onToggleSource,
  onClose,
}: {
  session: PageSession;
  source: boolean;
  onToggleSource: () => void;
  onClose: () => void;
}) => {
  const [place, setPlace] = useState<Arrangement | null>(null);
  const [moving, setMoving] = useState(false);
  const { readable } = readFrontMatter(sessionText(session));

  useEffect(() => {
    // What is on screen is stored first, so the tree read here has it.
    void flushSession(session)
      .then(() => readArrangement(getDatabase(), session.path))
      .then(setPlace);
  }, [session]);

  /**
   * Does something and closes the menu.
   * @param work - What to do.
   */
  const run = (work: () => unknown): void => {
    onClose();
    void work();
  };
  return (
    // The list to move to is a sheet of its own, so it takes focus when the button that asked for it is gone.
    <Sheet key={String(moving)} title={moving ? "Move to" : "Page actions"} onClose={onClose}>
      {moving && place ? (
        <MovePicker
          atTop={place.parent === ""}
          targets={place.targets.map(({ page, depth }) => ({
            ...{ id: page.id, title: page.title, icon: page.icon, depth },
            current: page.id === place.parent,
          }))}
          onPick={(parent) => run(() => move(session, parent))}
        />
      ) : (
        <PageMenu
          readable={readable}
          canAdd={place !== null}
          canUp={place !== null && place.at > 0}
          canDown={place !== null && place.at < place.siblings.length - 1}
          source={source}
          onAddSubpage={() => run(() => goTo(pageAddress(startDraft(place?.id))))}
          onMove={() => setMoving(true)}
          onUp={() => run(() => step(session, place!, -1))}
          onDown={() => run(() => step(session, place!, 1))}
          onToggleSource={() => run(onToggleSource)}
        />
      )}
    </Sheet>
  );
};
