/**
 * @file What a screen may do with the editor it shows, apart from being told about edits: read the text as it is this
 * moment, show a newer text, and put the cursor in it.
 */

import type { CrepeBuilder } from "@milkdown/crepe/builder";
import { setMarkdown } from "@milkdown/kit/utils";

import { viewOf } from "@/components/editor/commands/cursor";

/** An editor on screen. */
export type EditorHandle = {
  /** Gives the text, or `null` once the editor has been stopped. */
  read: () => string | null;
  /** Puts a text on screen, and says whether the editor now holds exactly it. */
  show: (markdown: string) => boolean;
  focus: () => void;
  /** Says the editor is being stopped, after which it holds nothing to read. */
  release: () => void;
};

/**
 * Finds the blank lines a text starts with, such as the one between the front matter and the first paragraph.
 * @param markdown - The Markdown.
 * @returns The blank lines.
 */
const blankLines = (markdown: string): string => /^(?:[ \t]*\r?\n)*/.exec(markdown)?.[0] ?? "";

/**
 * Wraps an editor for the screen that shows it.
 * @param crepe - The editor, once it is created.
 * @param initialMarkdown - The Markdown it was opened with.
 * @returns The handle.
 */
export const handleOf = (crepe: CrepeBuilder, initialMarkdown: string): EditorHandle => {
  let start = blankLines(initialMarkdown);
  let stopped = false;

  /**
   * Reads the text as it is now. The editor reports edits a moment later than they are made, and it drops the blank
   * lines at the start of a page that had no text yet, so they are put back.
   * @returns The Markdown, byte for byte what was opened when nothing was edited, or `null` from a stopped editor,
   * which would otherwise give an empty text that could be saved over the page.
   */
  const read = (): string | null => {
    if (stopped) return null;
    const markdown = crepe.getMarkdown();
    return markdown.startsWith(start) ? markdown : start + markdown;
  };

  /**
   * Shows a text that came from elsewhere. Only the blocks that differ change, so the cursor stays where it is in the
   * others. It is not reported as an edit and cannot be undone. It does not wait for an input method to finish a word,
   * because the editor would then put this text over what was typed in the meantime.
   * @param markdown - The Markdown to show.
   * @returns Whether the editor holds exactly this. A change that rearranges blocks, such as one inside a table, can
   * leave it holding something else, and then its text must not be used.
   */
  const show = (markdown: string): boolean => {
    if (stopped) return false;
    start = blankLines(markdown);
    crepe.editor.action(
      setMarkdown(markdown, { addToHistory: false, origin: "remote", deferWhileComposing: false }),
    );
    return read() === markdown;
  };

  /**
   * Puts the cursor in the text.
   */
  const focus = (): void => {
    if (!stopped) viewOf(crepe).focus();
  };

  /**
   * Stops the editor being read or changed.
   */
  const release = (): void => {
    stopped = true;
  };

  return { read, show, focus, release };
};
