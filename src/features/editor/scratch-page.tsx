/**
 * @file The scratch page: a screen with one page of Markdown to try the editor on. The text is
 * kept in this browser's local storage; storing pages as files in the owner's repository comes later.
 */

"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";

import { STARTER_MARKDOWN } from "@/features/editor/starter";

/**
 * Shown while the editor's code is being fetched.
 * @returns A short message.
 */
const EditorLoading = () => (
  <div className="text-muted-foreground p-4 text-sm">Loading editor…</div>
);

/** The editor is large, and touches the DOM when it loads, so it is fetched only in the browser. */
const MarkdownEditor = dynamic(
  () => import("@/features/editor/markdown-editor").then((module) => module.MarkdownEditor),
  { ssr: false, loading: EditorLoading },
);

/** The local storage key the scratch page is saved under. */
const STORAGE_KEY = "mokaye:scratch-page";

/** How long to wait after the last edit before saving. */
const SAVE_DELAY_MS = 300;

/**
 * Reads the saved page, or the starter text when nothing is saved or storage is unavailable.
 * @returns The Markdown to open.
 */
const load = (): string => {
  if (typeof window === "undefined") return STARTER_MARKDOWN;
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? STARTER_MARKDOWN;
  } catch {
    return STARTER_MARKDOWN;
  }
};

/**
 * Renders the scratch page.
 * @returns The screen.
 */
export const ScratchPage = () => {
  const [text, setText] = useState(load);
  const [mode, setMode] = useState<"rich" | "source">("rich");
  const latest = useRef(text);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /**
   * Remembers the newest text and saves it shortly after the last edit.
   * @param markdown - The page's full Markdown.
   */
  const handleChange = (markdown: string) => {
    latest.current = markdown;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, markdown);
      } catch {
        // Storage can be full or blocked; the text stays in memory for this session.
      }
    }, SAVE_DELAY_MS);
  };

  /**
   * Switches between the rich editor and the plain Markdown box, carrying the latest text across.
   * Either side then opens with that text and keeps its own copy while it is on screen.
   */
  const toggleMode = () => {
    setText(latest.current);
    setMode(mode === "rich" ? "source" : "rich");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="border-border flex h-11 shrink-0 items-center justify-between border-b px-4">
        <div className="flex items-baseline gap-2">
          <h1 className="text-[15px] font-semibold tracking-tight">Scratch page</h1>
          <span className="text-muted-foreground text-xs">Saved on this device</span>
        </div>
        <button
          type="button"
          onClick={toggleMode}
          className="hover:bg-accent text-muted-foreground h-8 rounded-md px-2.5 text-[13px]"
        >
          {mode === "rich" ? "Source" : "Rich editor"}
        </button>
      </header>
      {mode === "rich" ? (
        <MarkdownEditor initialMarkdown={text} onChange={handleChange} />
      ) : (
        <textarea
          aria-label="Markdown source"
          defaultValue={text}
          onChange={(event) => handleChange(event.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          className="min-h-0 w-full flex-1 resize-none bg-transparent p-4 font-mono text-base leading-relaxed outline-none"
        />
      )}
    </div>
  );
};
