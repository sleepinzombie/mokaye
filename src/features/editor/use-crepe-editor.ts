/**
 * @file The hook that owns a Milkdown Crepe editor's lifecycle: it creates the editor in a host
 * element, reports every edit, keeps the latest editor state for the toolbar, and destroys the
 * editor when it is no longer wanted. The editor component only lays the result out.
 */

"use client";

import "@milkdown/crepe/theme/common/style.css";
import "./editor.css";
import "./block-menu.css";
import "./popups.css";

import { Crepe, CrepeFeature } from "@milkdown/crepe";
import type { EditorState } from "@milkdown/kit/prose/state";
import { useEffect, useRef, useState } from "react";

import { CODE_THEME } from "@/features/editor/code-theme";
import { renderBlockMenu } from "@/features/editor/block-menu/block-menu-renderer";
import { configureAccessibility } from "@/features/editor/accessibility";
import { viewOf } from "@/features/editor/commands/cursor";
import { configureSerializer } from "@/features/editor/serializer";

/**
 * Builds a Crepe editor with its floating pop-ups switched off, the serializer configured to keep
 * unedited pages byte for byte, and the editing area made readable to a screen reader.
 * @param host - The element the editor is drawn into.
 * @param initialMarkdown - The Markdown to open.
 * @returns The editor, not yet created.
 */
const buildEditor = (host: HTMLElement, initialMarkdown: string): Crepe => {
  // The block menu is mounted in the editor's frame, so on a phone it can sit above the toolbar.
  const frame = host.closest<HTMLElement>("[data-editor-frame]");
  const editor = new Crepe({
    root: host,
    defaultValue: initialMarkdown,
    features: {
      [CrepeFeature.AI]: false,
      [CrepeFeature.TopBar]: false,
      [CrepeFeature.Latex]: false,
      [CrepeFeature.Toolbar]: false,
    },
    featureConfigs: {
      [CrepeFeature.CodeMirror]: { theme: CODE_THEME },
      [CrepeFeature.BlockEdit]: {
        renderMenu: renderBlockMenu,
        slashMenu: { root: frame ?? undefined },
        textGroup: { h4: null, h5: null, h6: null },
        listGroup: {
          bulletList: { label: "Bullet list" },
          orderedList: { label: "Numbered list" },
          taskList: { label: "Checklist" },
        },
        advancedGroup: { image: null, math: null, codeBlock: { label: "Code block" } },
      },
    },
  });
  configureSerializer(editor);
  configureAccessibility(editor);
  return editor;
};

/**
 * Creates an editor in a host element and tells the caller about its edits and its state.
 *
 * Changing `initialMarkdown` creates a new editor, so a caller must hand it the text once and keep
 * the latest text elsewhere instead of feeding changes back in.
 * @param initialMarkdown - The Markdown to open.
 * @param onChange - Called with the full Markdown after every edit.
 * @returns The ref for the element that holds the editor, the editor once it is ready, and its
 * latest ProseMirror state, both null until then.
 * @example
 * const { rootRef, crepe, state } = useCrepeEditor(markdown, setMarkdown);
 * // <div ref={rootRef} />, with a toolbar that takes crepe and state.
 */
export const useCrepeEditor = (initialMarkdown: string, onChange: (markdown: string) => void) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const [crepe, setCrepe] = useState<Crepe | null>(null);
  const [state, setState] = useState<EditorState | null>(null);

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
    const editor = buildEditor(host, initialMarkdown);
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
    // on a phone), so the state is also read after the browser reports a selection change. The
    // read waits a frame so ProseMirror has handled the same event first.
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

  return { rootRef, crepe, state };
};
