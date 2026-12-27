/**
 * @file The Markdown editor: Milkdown's Crepe editor with its floating pop-ups switched off and
 * the app's own toolbar below it. The text scrolls inside its own area, so the page never moves.
 */

"use client";

import { useFocusWithin } from "@/hooks/use-focus-within";
import { Toolbar } from "@/components/editor/toolbar";
import { useCrepeEditor } from "@/components/editor/use-crepe-editor";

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
  const { rootRef, crepe, state } = useCrepeEditor(initialMarkdown, onChange);
  const { ref, focused, onFocus, onBlur } = useFocusWithin<HTMLDivElement>();

  return (
    <div
      ref={ref}
      data-editor-frame
      className="relative flex min-h-0 flex-1 flex-col"
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <div ref={rootRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" />
      <Toolbar crepe={crepe} state={state} visible={focused} />
    </div>
  );
};
