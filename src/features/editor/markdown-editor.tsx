/**
 * @file The Markdown editor: Milkdown's Crepe editor with its floating pop-ups switched off and
 * the app's own toolbar below it. The text scrolls inside its own area, so the page never moves.
 */

"use client";

import "@milkdown/crepe/theme/common/style.css";
import "./editor.css";

import { Crepe, CrepeFeature } from "@milkdown/crepe";
import type { EditorState } from "@milkdown/kit/prose/state";
import { useEffect, useRef, useState } from "react";

import { viewOf } from "@/features/editor/commands";
import { configureSerializer } from "@/features/editor/serializer";
import { Toolbar } from "@/features/editor/toolbar";

/**
 * Renders the editor and its toolbar.
 *
 * Changing `initialMarkdown` creates a new editor, so a parent must hand it the text once and keep
 * the latest text elsewhere instead of feeding changes back in.
 * @param props - The component props.
 * @param props.initialMarkdown - The Markdown to open.
 * @param props.onChange - Called with the full Markdown after every edit.
 * @returns The editor column.
 */
export const MarkdownEditor = ({
  initialMarkdown,
  onChange,
}: {
  initialMarkdown: string;
  onChange: (markdown: string) => void;
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const [crepe, setCrepe] = useState<Crepe | null>(null);
  const [state, setState] = useState<EditorState | null>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    // Each editor gets its own host element, so a React development re-run cannot leave two
    // editors writing into one container.
    const host = document.createElement("div");
    root.appendChild(host);
    const editor = new Crepe({
      root: host,
      defaultValue: initialMarkdown,
      features: {
        [CrepeFeature.AI]: false,
        [CrepeFeature.TopBar]: false,
        [CrepeFeature.Latex]: false,
        [CrepeFeature.Toolbar]: false,
      },
    });
    configureSerializer(editor);
    editor.on((listen) => {
      listen.markdownUpdated((_ctx, markdown) => onChangeRef.current(markdown));
      listen.updated(() => setState(viewOf(editor).state));
      listen.selectionUpdated(() => setState(viewOf(editor).state));
    });

    let active = true;
    const created = editor.create().then(() => {
      if (!active) return;
      setCrepe(editor);
      setState(viewOf(editor).state);
    });
    return () => {
      active = false;
      setCrepe(null);
      setState(null);
      void created.then(async () => {
        await editor.destroy();
        host.remove();
      });
    };
  }, [initialMarkdown]);

  useEffect(() => {
    if (!crepe) return;
    // The editor's own events miss some selection moves (a tap or a drag of the selection handles
    // on a phone), so the toolbar also reads the state after the browser reports a selection change.
    // The read waits a frame so ProseMirror has handled the same event first.
    let frame = 0;
    /**
     * Schedules a read of the editor state for the next frame, replacing any read still waiting.
     */
    const refresh = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setState(viewOf(crepe).state));
    };
    document.addEventListener("selectionchange", refresh);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", refresh);
    };
  }, [crepe]);

  return (
    <div
      ref={wrapperRef}
      className="flex min-h-0 flex-1 flex-col"
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!wrapperRef.current?.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <div ref={rootRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" />
      <Toolbar crepe={crepe} state={state} visible={focused} />
    </div>
  );
};
