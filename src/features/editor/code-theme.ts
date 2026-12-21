/**
 * @file How code is coloured in a code block. The colours are the app's own tokens, so a code block
 * follows the theme, the mode and the accent like the rest of the page, instead of keeping the
 * fixed palette that the editor ships with, which is unreadable on a light page.
 */

import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";

/** Which token colour each kind of code takes. Anything not listed is drawn in the text colour. */
const HIGHLIGHT = HighlightStyle.define([
  {
    tag: [tags.keyword, tags.operatorKeyword, tags.modifier, tags.controlKeyword],
    color: "var(--primary)",
  },
  { tag: [tags.string, tags.regexp, tags.special(tags.string)], color: "var(--success)" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "var(--warning)" },
  {
    tag: [tags.comment, tags.lineComment, tags.blockComment],
    color: "var(--muted-foreground)",
    fontStyle: "italic",
  },
  { tag: [tags.punctuation, tags.operator, tags.bracket], color: "var(--muted-foreground)" },
  { tag: [tags.invalid], color: "var(--destructive)" },
]);

/** The extensions for the editor's code blocks: the colours, and a name and a tab stop for the text area. */
export const CODE_THEME = [
  syntaxHighlighting(HIGHLIGHT),
  EditorView.contentAttributes.of({ "aria-label": "Code", tabindex: "0" }),
];
