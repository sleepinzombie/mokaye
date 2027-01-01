/**
 * @file Tells whether someone is typing in part of the screen, so that nothing is changed under their cursor.
 */

/** The places text is typed: a field, the editor and the plain Markdown box. */
const TEXT_FIELDS = 'input, textarea, [contenteditable="true"]';

/**
 * Tells whether the cursor is in a text field with the app on screen.
 * @param frame - The part of the screen to look in.
 * @returns Whether someone is typing there.
 */
export const typingIn = (frame: Element | null): boolean =>
  document.visibilityState === "visible" &&
  document.hasFocus() &&
  Boolean(frame?.contains(document.activeElement)) &&
  Boolean(document.activeElement?.matches(TEXT_FIELDS));
