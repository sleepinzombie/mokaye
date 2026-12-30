/**
 * @file The page's menu, open in its sheet: its actions, the list to move it to or the choice of its icon, and what
 * each does. It is loaded when the menu is first opened.
 */

"use client";

import { useEffect, useState } from "react";

import { Sheet } from "@/components/ui/sheet/sheet";
import { startDraft } from "@/features/pages/draft";
import { IconPicker } from "@/features/pages/icon-picker";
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
 * Gives the open page an icon, or takes its icon away.
 * @param session - The open page.
 * @param icon - An emoji, or an empty string.
 */
const choose = async (session: PageSession, icon: string): Promise<void> => {
  setInPage(session, "icon", icon);
  await flushSession(session);
};

const TITLES = { actions: "Page actions", move: "Move to", icon: "Page icon" };

/**
 * Renders the sheet.
 * @param props - The component props.
 * @param props.session - The open page.
 * @param props.start - What it shows first: the actions, or the choice of icon.
 * @param props.source - Whether the plain Markdown is on screen.
 * @param props.onToggleSource - Called to switch between the editor and the Markdown.
 * @param props.onClose - Called when the menu is done with.
 * @returns The sheet, with the page's place filled in once it is read.
 */
export const PageActionsSheet = ({
  session,
  start,
  source,
  onToggleSource,
  onClose,
}: {
  session: PageSession;
  start: "actions" | "icon";
  source: boolean;
  onToggleSource: () => void;
  onClose: () => void;
}) => {
  const [place, setPlace] = useState<Arrangement | null>(null);
  const [view, setView] = useState<keyof typeof TITLES>(start);
  const { readable, texts } = readFrontMatter(sessionText(session));
  const icon = texts.icon?.trim() || null;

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
    // Each view is a sheet of its own, so it takes focus when the button that asked for it is gone.
    <Sheet key={view} title={TITLES[view]} onClose={onClose}>
      {view === "icon" && (
        <IconPicker icon={icon} onPick={(next) => run(() => choose(session, next))} />
      )}
      {view === "move" && place && (
        <MovePicker
          atTop={place.parent === ""}
          targets={place.targets.map(({ page, depth }) => ({
            ...{ id: page.id, title: page.title, icon: page.icon, depth },
            current: page.id === place.parent,
          }))}
          onPick={(parent) => run(() => move(session, parent))}
        />
      )}
      {view === "actions" && (
        <PageMenu
          readable={readable}
          hasIcon={icon !== null}
          onIcon={() => setView("icon")}
          canAdd={place !== null}
          canUp={place !== null && place.at > 0}
          canDown={place !== null && place.at < place.siblings.length - 1}
          source={source}
          onAddSubpage={() => run(() => goTo(pageAddress(startDraft(place?.id))))}
          onMove={() => setView("move")}
          onUp={() => run(() => step(session, place!, -1))}
          onDown={() => run(() => step(session, place!, 1))}
          onToggleSource={() => run(onToggleSource)}
        />
      )}
    </Sheet>
  );
};
