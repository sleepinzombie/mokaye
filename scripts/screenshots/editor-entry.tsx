/**
 * @file The page the screenshot script bundles to photograph the editor. The editor only exists in the
 * browser, so a static render would show its loading text. This mounts the app's own `MarkdownEditor`,
 * imported directly instead of through `next/dynamic`, with a made-up page as its text, in a frame
 * that fills the window as the app's shell does. It is bundled by `bun build` into the build's chunk
 * folder and loaded by the page that `render.shots.tsx` writes.
 */

import { createRoot } from "react-dom/client";

import { MarkdownEditor } from "@/components/editor/markdown-editor";
import { TitleField } from "@/components/ui/title-field/title-field";
import { PageHeader } from "@/features/pages/page-header";
import { PageView } from "@/features/pages/page-view";
import { ConflictBanner } from "@/features/pages/conflict-banner";
import { DayHeader } from "@/features/pages/day-header";
import { DayView } from "@/features/pages/day-view";
import { CONFLICT_PAGE, DAY_BODY, EDITOR_MENU_PAGE, EDITOR_PAGE } from "./editor-page";
import { PAGE_BODY, PAGE_TITLE } from "./page-fixtures";

/**
 * Ignores an edit, since nothing in a picture is saved.
 */
const IGNORE = (): void => {};

const root = document.getElementById("root");
if (!root) {
  throw new Error("The page has no #root element to mount the editor in.");
}

/** A page with its title above the text, as the app shows it. */
const PAGE = (
  <PageView title={PAGE_TITLE} status="Saved on this device" onMenu={IGNORE}>
    <MarkdownEditor
      initialMarkdown={() => PAGE_BODY}
      onChange={IGNORE}
      header={
        <PageHeader
          title={PAGE_TITLE}
          icon="🏔️"
          onIcon={IGNORE}
          readable
          isNew={false}
          onRename={IGNORE}
          onEnter={IGNORE}
        />
      }
    />
  </PageView>
);

/**
 * A journal day, with text or with none yet.
 * @param body - The text.
 * @returns The screen.
 */
const day = (body: string) => (
  <DayView
    status={body ? "Not published" : ""}
    source={false}
    onToggleSource={IGNORE}
    publish={body ? { busy: false, onPublish: IGNORE } : undefined}
  >
    <MarkdownEditor
      initialMarkdown={() => body}
      onChange={IGNORE}
      header={<DayHeader date="Friday, 1 January 2027" />}
    />
  </DayView>
);

/** The same page while two devices' changes wait for a choice. */
const CONFLICTED = (
  <PageView title={PAGE_TITLE} status="Not published" onMenu={IGNORE}>
    <MarkdownEditor
      initialMarkdown={() => CONFLICT_PAGE}
      onChange={IGNORE}
      header={
        <>
          <TitleField
            value={PAGE_TITLE}
            placeholder="Untitled"
            onChange={IGNORE}
            onEnter={IGNORE}
          />
          <ConflictBanner text={CONFLICT_PAGE} onKeep={IGNORE} />
        </>
      }
    />
  </PageView>
);

createRoot(root).render(
  <div className="bg-background text-foreground fixed inset-0 flex flex-col">
    {root.dataset.page === "conflict" ? (
      CONFLICTED
    ) : root.dataset.page === "day" ? (
      day(DAY_BODY)
    ) : root.dataset.page === "day-empty" ? (
      day("")
    ) : root.dataset.page === "page" ? (
      PAGE
    ) : (
      <MarkdownEditor
        initialMarkdown={() => (root.dataset.page === "menu" ? EDITOR_MENU_PAGE : EDITOR_PAGE)}
        onChange={IGNORE}
      />
    )}
  </div>,
);
