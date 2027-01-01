/**
 * @file The hook that owns an editor's lifecycle: it loads the editor's code, starts an editor in a host element, reports
 * every edit, keeps the latest editor state for the toolbar, and stops the editor when it is no longer wanted. The
 * component around it only lays the result out, and can be used before the editor has loaded.
 */

"use client";

import type { EditorState } from "@milkdown/kit/prose/state";
import { useEffect, useRef, useState } from "react";

import type { RunningEditor } from "@/components/editor/start-editor";

/**
 * Creates an editor in a host element and tells the caller about its edits and its state.
 *
 * The text is asked for each time an editor is created, so an editor made again, after a change of `revision` or a
 * hot reload in development, opens the text as it is then and not as it was at first.
 * @param initialMarkdown - Gives the Markdown to open.
 * @param onChange - Called with the full Markdown after every edit.
 * @param revision - Raised to create a new editor for a text it has held before.
 * @returns The ref for the element that holds the editor, the editor once it is ready, and its
 * latest ProseMirror state, both null until then.
 * @example
 * const { rootRef, editor, state } = useCrepeEditor(markdown, setMarkdown);
 * // <div ref={rootRef} />, with a toolbar that takes editor.crepe and state.
 */
export const useCrepeEditor = (
  initialMarkdown: () => string,
  onChange: (markdown: string) => void,
  revision = 0,
) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const initialRef = useRef(initialMarkdown);
  const [editor, setEditor] = useState<RunningEditor | null>(null);
  const [state, setState] = useState<EditorState | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
    initialRef.current = initialMarkdown;
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let active = true;
    /**
     * Reports an edit, unless the component is gone.
     * @param markdown - The full Markdown.
     */
    const onEdit = (markdown: string): void => {
      if (active) onChangeRef.current(markdown);
    };
    /**
     * Keeps the editor's state, unless the component is gone.
     * @param next - The state.
     */
    const onState = (next: EditorState): void => {
      if (active) setState(next);
    };
    const started = import("@/components/editor/start-editor").then(async ({ startEditor }) => {
      if (!active) return null;
      const running = await startEditor(root, initialRef.current(), { onEdit, onState });
      if (active) setEditor(running);
      return running;
    });
    return () => {
      active = false;
      setEditor(null);
      setState(null);
      void started.then((running) => running?.stop());
    };
  }, [revision]);

  return { rootRef, editor, state };
};
