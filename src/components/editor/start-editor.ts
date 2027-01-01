/**
 * @file Starts an editor in an element and stops it again. This module brings in the whole of Milkdown, so it is only
 * ever loaded with a dynamic import, once a screen shows a page.
 */

import type { CrepeBuilder } from "@milkdown/crepe/builder";
import type { EditorState } from "@milkdown/kit/prose/state";

import { viewOf } from "@/components/editor/commands/cursor";
import { createEditor } from "@/components/editor/create-editor";
import { handleOf, type EditorHandle } from "@/components/editor/handle";

/** What a running editor tells the component that shows it. */
export type EditorEvents = {
  onEdit: (markdown: string) => void;
  onState: (state: EditorState) => void;
};

/** An editor that has started. */
export type RunningEditor = {
  crepe: CrepeBuilder;
  handle: EditorHandle;
  stop: () => Promise<void>;
};

/**
 * Starts an editor.
 * @param root - The element to draw it into.
 * @param initialMarkdown - The Markdown to open.
 * @param events - What to call as it is used.
 * @returns The editor, once it can be used.
 */
export const startEditor = async (
  root: HTMLElement,
  initialMarkdown: string,
  events: EditorEvents,
): Promise<RunningEditor> => {
  // Each editor gets its own host element, so a React development re-run cannot leave two
  // editors writing into one container.
  const host = document.createElement("div");
  root.appendChild(host);
  const crepe = createEditor(host, initialMarkdown);
  /**
   * Reports the editor's state.
   */
  const report = (): void => events.onState(viewOf(crepe).state);
  crepe.on((listen) => {
    listen.markdownUpdated((_ctx, markdown) => events.onEdit(markdown));
    listen.updated(report);
    listen.selectionUpdated(report);
  });
  await crepe.create();
  report();

  // The editor's own events miss some selection moves (a tap or a drag of the selection handles
  // on a phone), so the state is also read after the browser reports a selection change. The
  // read waits a frame so ProseMirror has handled the same event first.
  let frame = 0;
  /**
   * Schedules a read of the editor state for the next frame, replacing any read still waiting.
   */
  const refresh = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(report);
  };
  document.addEventListener("selectionchange", refresh);

  const handle = handleOf(crepe, initialMarkdown);

  /**
   * Removes the editor.
   */
  const stop = async (): Promise<void> => {
    handle.release();
    cancelAnimationFrame(frame);
    document.removeEventListener("selectionchange", refresh);
    await crepe.destroy();
    host.remove();
  };
  return { crepe, handle, stop };
};
