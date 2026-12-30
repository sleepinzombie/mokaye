/**
 * @file The Markdown editor: Milkdown's Crepe editor with its floating pop-ups switched off and
 * the app's own toolbar below it. The text scrolls inside its own area, so the page never moves. What sits above the
 * text is there at once; the editor's own code is large, so it is fetched when the component is shown.
 */

"use client";

import "./frame.css";

import dynamic from "next/dynamic";
import { useEffect, type ReactNode } from "react";

import type { EditorHandle } from "@/components/editor/handle";
import { useCrepeEditor } from "@/components/editor/use-crepe-editor";
import { useFocusWithin } from "@/hooks/use-focus-within";

const Toolbar = dynamic(
  () => import("@/components/editor/toolbar").then((module) => module.Toolbar),
  { ssr: false },
);

/**
 * Renders the editor and its toolbar.
 *
 * Changing `revision` creates a new editor. It opens what `initialMarkdown` gives at that moment, so a parent keeps
 * the latest text and hands it over there, instead of feeding changes back in.
 * @param props - The component props.
 * @param props.initialMarkdown - Gives the Markdown to open, asked each time an editor is created.
 * @param props.revision - Raised to open the text again.
 * @param props.header - What sits above the text and scrolls with it, such as the page's title.
 * @param props.onChange - Called with the full Markdown after every edit.
 * @param props.onReady - Called with the editor once it can be used, and with null when it goes away. It must be the
 * same function on every render.
 * @returns The editor column.
 */
export const MarkdownEditor = ({
  initialMarkdown,
  revision,
  header,
  onChange,
  onReady,
}: {
  initialMarkdown: () => string;
  revision?: number;
  header?: ReactNode;
  onChange: (markdown: string) => void;
  onReady?: (editor: EditorHandle | null) => void;
}) => {
  const { rootRef, editor, state } = useCrepeEditor(initialMarkdown, onChange, revision);
  const { ref, focused, onFocus, onBlur } = useFocusWithin<HTMLDivElement>();
  const {
    ref: headerRef,
    focused: inHeader,
    onFocus: enterHeader,
    onBlur: leaveHeader,
  } = useFocusWithin<HTMLDivElement>();

  useEffect(() => {
    if (!editor || !onReady) return;
    onReady(editor.handle);
    return () => onReady(null);
  }, [editor, onReady]);

  return (
    <div
      ref={ref}
      data-editor-frame
      className="relative flex min-h-0 flex-1 flex-col"
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        {header && (
          <div ref={headerRef} className="editor-header" onFocus={enterHeader} onBlur={leaveHeader}>
            {header}
          </div>
        )}
        {!editor && <p className="editor-loading text-muted-foreground text-sm">Loading editor…</p>}
        <div ref={rootRef} className="editor-root" />
      </div>
      {editor && state && (
        <Toolbar crepe={editor.crepe} state={state} visible={focused && !inHeader} />
      )}
    </div>
  );
};
