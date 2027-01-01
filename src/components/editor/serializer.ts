/**
 * @file Serializer settings that keep Mokaye's files stable on disk.
 *
 * Source preservation makes an unedited page come back byte for byte, and writes only the blocks
 * that changed in an edited one, so opening and saving a page never rewrites its file. The options
 * below apply to the blocks that are written: dashes for thematic breaks and bullets, and a
 * wrapper around the text handler that keeps GitHub's alert markers and typed double brackets from
 * being escaped, because escaping them breaks the alert on GitHub and clutters the file.
 */

import type { CrepeBuilder } from "@milkdown/crepe/builder";
import { preserveSourceCtx, remarkStringifyOptionsCtx } from "@milkdown/kit/core";

/** Matches an alert marker such as `[!NOTE]` at the start of a text node after the serializer escaped its bracket. */
const ESCAPED_ALERT = /^\\\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i;

/**
 * Undoes the escaping the serializer applies to alert markers and double brackets.
 * @param text - Serialized text from the text handler.
 * @returns The text with `\[!NOTE]` and `\[\[` written as `[!NOTE]` and `[[`.
 */
export const unescapeText = (text: string): string =>
  text.replace(ESCAPED_ALERT, "[!$1]").replace(/\\\[\\\[/g, "[[");

/**
 * Wraps a serializer handler so its output goes through {@link unescapeText}.
 * @param handler - The handler to wrap, with whatever arguments the serializer passes it.
 * @returns A handler with the same arguments and the unescaped output.
 */
const wrapTextHandler =
  <Args extends unknown[]>(handler: (...args: Args) => string) =>
  (...args: Args): string =>
    unescapeText(handler(...args));

/**
 * Applies the serializer settings to an editor that has not been created yet.
 * @param crepe - The editor, before `create()` is called.
 * @param preserve - Whether to keep unedited Markdown byte for byte. Only tests turn this off.
 */
export const configureSerializer = (crepe: CrepeBuilder, preserve = true): void => {
  crepe.editor.config((ctx) => {
    ctx.set(preserveSourceCtx, preserve);
    ctx.update(remarkStringifyOptionsCtx, (previous) => {
      const text = previous.handlers?.text;
      return {
        ...previous,
        rule: "-" as const,
        bullet: "-" as const,
        handlers: { ...previous.handlers, ...(text && { text: wrapTextHandler(text) }) },
      };
    });
  });
};
