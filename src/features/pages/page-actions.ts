/**
 * @file What is done to the open page: moving it, giving it an icon and moving it to the Trash.
 */

import { noteTrashed } from "@/features/pages/just-trashed";
import { goTo, LIST_ADDRESS } from "@/lib/pages/address";
import { writeOrders, type Arrangement } from "@/lib/pages/arrange";
import { readFrontMatter } from "@/lib/pages/front-matter";
import { flushSession, sessionText, setInPage, type PageSession } from "@/lib/pages/page-session";
import { reorder } from "@/lib/pages/place";
import { pageTimestamp } from "@/lib/pages/timestamp";
import { getDatabase } from "@/lib/store/db";

/**
 * Moves the open page one place among its siblings, giving keys to the others that need one.
 * @param session - The open page.
 * @param place - Where it is.
 * @param by - `-1` for up, `1` for down.
 */
export const step = async (session: PageSession, place: Arrangement, by: -1 | 1): Promise<void> => {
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
export const move = async (session: PageSession, parent: string): Promise<void> => {
  setInPage(session, "parent", parent);
  setInPage(session, "order", "");
  await flushSession(session);
};

/**
 * Gives the open page an icon, or takes its icon away.
 * @param session - The open page.
 * @param icon - An emoji, or an empty string.
 */
export const choose = async (session: PageSession, icon: string): Promise<void> => {
  setInPage(session, "icon", icon);
  await flushSession(session);
};

/**
 * Moves the open page to the Trash and goes to the list, which offers to undo it.
 * @param session - The open page.
 * @param id - The page's id.
 */
export const moveToTrash = async (session: PageSession, id: string): Promise<void> => {
  setInPage(session, "trashed", pageTimestamp(new Date()));
  await flushSession(session);
  noteTrashed({ id, title: readFrontMatter(sessionText(session)).texts.title ?? "" });
  goTo(LIST_ADDRESS);
};
