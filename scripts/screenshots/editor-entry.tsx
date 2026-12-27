/**
 * @file The page the screenshot script bundles to photograph the editor. The editor only exists in the
 * browser, so a static render would show its loading text. This mounts the app's own `MarkdownEditor`,
 * imported directly instead of through `next/dynamic`, with a made-up page as its text, in a frame
 * that fills the window as the app's shell does. It is bundled by `bun build` into the build's chunk
 * folder and loaded by the page that `render.shots.tsx` writes.
 */

import { createRoot } from "react-dom/client";

import { MarkdownEditor } from "@/components/editor/markdown-editor";
import { EDITOR_MENU_PAGE, EDITOR_PAGE } from "./editor-page";

/**
 * Ignores an edit, since nothing in a picture is saved.
 */
const IGNORE = (): void => {};

const root = document.getElementById("root");
if (!root) {
  throw new Error("The page has no #root element to mount the editor in.");
}

createRoot(root).render(
  <div className="bg-background text-foreground fixed inset-0 flex flex-col">
    <MarkdownEditor
      initialMarkdown={root.dataset.page === "menu" ? EDITOR_MENU_PAGE : EDITOR_PAGE}
      onChange={IGNORE}
    />
  </div>,
);
