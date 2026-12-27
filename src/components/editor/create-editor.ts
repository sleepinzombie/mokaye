/**
 * @file Puts the editor together from Crepe's builder and only the features Mokaye uses. The `Crepe` class
 * would be shorter, but it imports every feature whether it is on or off, so maths, the AI tools and two
 * toolbars would reach the browser without ever being shown. Import from `@milkdown/crepe/builder` and
 * `@milkdown/crepe/feature/...`, never from `@milkdown/crepe` itself, or they all come back.
 */

import "./crepe.css";
import "./editor.css";
import "./block-menu.css";
import "./popups.css";

import { languages } from "@codemirror/language-data";
import { CrepeBuilder } from "@milkdown/crepe/builder";
import { blockEdit } from "@milkdown/crepe/feature/block-edit";
import { codeMirror } from "@milkdown/crepe/feature/code-mirror";
import { cursor } from "@milkdown/crepe/feature/cursor";
import { imageBlock } from "@milkdown/crepe/feature/image-block";
import { linkTooltip } from "@milkdown/crepe/feature/link-tooltip";
import { listItem } from "@milkdown/crepe/feature/list-item";
import { placeholder } from "@milkdown/crepe/feature/placeholder";
import { table } from "@milkdown/crepe/feature/table";

import { configureAccessibility } from "@/components/editor/accessibility";
import { renderBlockMenu } from "@/components/editor/block-menu/block-menu-renderer";
import { CODE_THEME } from "@/components/editor/code-theme";
import { configureSerializer } from "@/components/editor/serializer";

/**
 * Builds an editor with the serializer configured to keep unedited pages byte for byte, and the editing
 * area made readable to a screen reader. The features are added in the order the `Crepe` class adds them.
 * @param host - The element the editor is drawn into.
 * @param initialMarkdown - The Markdown to open.
 * @returns The editor, not yet created.
 */
export const createEditor = (host: HTMLElement, initialMarkdown: string): CrepeBuilder => {
  // The block menu is mounted in the editor's frame, so on a phone it can sit above the toolbar.
  const frame = host.closest<HTMLElement>("[data-editor-frame]");
  const editor = new CrepeBuilder({ root: host, defaultValue: initialMarkdown })
    .addFeature(cursor)
    .addFeature(listItem)
    .addFeature(linkTooltip)
    .addFeature(imageBlock)
    .addFeature(blockEdit, {
      renderMenu: renderBlockMenu,
      slashMenu: { root: frame ?? undefined },
      textGroup: { h4: null, h5: null, h6: null },
      listGroup: {
        bulletList: { label: "Bullet list" },
        orderedList: { label: "Numbered list" },
        taskList: { label: "Checklist" },
      },
      advancedGroup: { image: null, math: null, codeBlock: { label: "Code block" } },
    })
    .addFeature(placeholder)
    .addFeature(codeMirror, { theme: CODE_THEME, languages })
    .addFeature(table);
  configureSerializer(editor);
  configureAccessibility(editor);
  return editor;
};
