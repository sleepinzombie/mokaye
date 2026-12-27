/**
 * @file The Markdown editor as a lazily loaded component. The editor is large and touches the DOM
 * when it loads, so its code is fetched only in the browser, and only when a screen shows it.
 */

"use client";

import dynamic from "next/dynamic";

/**
 * Shown while the editor's code is being fetched.
 * @returns A short message.
 */
const EditorLoading = () => (
  <div className="text-muted-foreground p-4 text-sm">Loading editor…</div>
);

export const LazyMarkdownEditor = dynamic(
  () => import("@/components/editor/markdown-editor").then((module) => module.MarkdownEditor),
  { ssr: false, loading: EditorLoading },
);
