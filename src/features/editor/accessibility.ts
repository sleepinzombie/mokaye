/**
 * @file Makes the editor usable with a keyboard alone and readable with a screen reader.
 *
 * - Tab leaves the editor. Crepe turns on Milkdown's indent plugin, which makes Tab insert two spaces
 *   wherever the caret is, so a keyboard user could never move past the editor and a stray Tab wrote
 *   spaces into the file. Lists are indented with the toolbar instead.
 * - The editing area is named and is a stop for the Tab key that assistive technology recognises.
 * - Crepe's list items get the roles a list needs. Crepe draws each list item as a `div` holding an
 *   `li`, so a `ul` holds `div`s, which a screen reader does not read as a list; each `div` is given the
 *   `listitem` role and the `li` inside it none. Only attributes outside the editable text change, and
 *   ProseMirror ignores those, so editing and the Markdown it writes are untouched.
 */

import type { CrepeBuilder } from "@milkdown/crepe/builder";
import { indentPlugin } from "@milkdown/kit/plugin/indent";
import { Plugin } from "@milkdown/kit/prose/state";
import type { EditorView } from "@milkdown/kit/prose/view";
import { $prose } from "@milkdown/kit/utils";

/** The name a screen reader gives the editing area. */
export const EDITOR_LABEL = "Page text";

/** The attributes the editing area gets on top of ProseMirror's own. */
const EDITOR_ATTRIBUTES = {
  role: "textbox",
  "aria-multiline": "true",
  "aria-label": EDITOR_LABEL,
  tabindex: "0",
};

/**
 * Gives every list item block under an element the roles a list needs, leaving the ones that have them.
 * @param root - The editor's root element.
 */
const fixListRoles = (root: HTMLElement): void => {
  for (const block of root.querySelectorAll<HTMLElement>(".milkdown-list-item-block")) {
    if (block.getAttribute("role") !== "listitem") block.setAttribute("role", "listitem");
    const item = block.querySelector(":scope > li");
    if (item && item.getAttribute("role") !== "none") item.setAttribute("role", "none");
  }
};

/**
 * Names the code block's language list and marks its rows as options. Crepe marks the list as a listbox
 * but its rows as list items, and gives the list no name, so a screen reader cannot use it.
 * @param root - The editor's root element.
 */
const fixLanguagePicker = (root: HTMLElement): void => {
  for (const list of root.querySelectorAll<HTMLElement>(".language-list")) {
    if (!list.hasAttribute("aria-label")) list.setAttribute("aria-label", "Languages");
    for (const row of list.querySelectorAll<HTMLElement>(':scope > [role="listitem"]')) {
      row.setAttribute("role", "option");
    }
  }
};

/**
 * Fixes the list roles after a change, when a list item may have been added.
 * @param view - The editor view.
 */
const fixListRolesOf = (view: EditorView): void => {
  fixListRoles(view.dom);
};

/**
 * Builds the plugin's view, which fixes the list roles when the editor starts and after each change, and
 * the language picker when it opens, which is not a change to the editor's own state.
 * @param view - The editor view.
 * @returns The plugin view.
 */
const pluginView = (view: EditorView) => {
  fixListRoles(view.dom);

  /**
   * Fixes the language picker after the editor's elements change.
   */
  const onMutation = (): void => fixLanguagePicker(view.dom);
  const picker = new MutationObserver(onMutation);
  picker.observe(view.dom, { childList: true, subtree: true });

  /**
   * Stops watching when the editor is destroyed.
   */
  const destroy = (): void => picker.disconnect();
  return { update: fixListRolesOf, destroy };
};

/** The plugin, in the form Milkdown takes. */
const accessibility = $prose(
  () => new Plugin({ props: { attributes: EDITOR_ATTRIBUTES }, view: pluginView }),
);

/**
 * Adds the plugin to an editor that has not been created yet, and takes away the binding that kept
 * the Tab key inside it. Only the indent plugin's key binding is removed: Crepe still sets its
 * configuration, which would fail without it. Before the editor is created, removing a plugin takes
 * effect at once, so the promise it returns has nothing left to wait for.
 * @param crepe - The editor, before `create()` is called.
 */
export const configureAccessibility = (crepe: CrepeBuilder): void => {
  crepe.editor.use(accessibility);
  void crepe.editor.remove(indentPlugin);
};
