/**
 * @file The large field at the top of a page that holds its title. It is a text area, so a long title wraps
 * instead of scrolling sideways on a phone, but it holds one line of text: Enter does not add a line, it
 * calls `onEnter`, which moves on to the text.
 */

"use client";

import { useLayoutEffect, useRef, type KeyboardEvent } from "react";

/**
 * Renders the title field.
 * @param props - The component props.
 * @param props.value - The title.
 * @param props.placeholder - What to show while there is no title.
 * @param props.startHere - Whether to start with the cursor in the field, for a new page.
 * @param props.readOnly - Whether the title can only be read.
 * @param props.onChange - Called with the title after every edit.
 * @param props.onEnter - Called when Enter is pressed.
 * @returns The field.
 * @example
 * <TitleField value={title} placeholder="Untitled" onChange={rename} onEnter={focusText} />
 */
export const TitleField = ({
  value,
  placeholder,
  startHere = false,
  readOnly = false,
  onChange,
  onEnter,
}: {
  value: string;
  placeholder: string;
  startHere?: boolean;
  readOnly?: boolean;
  onChange: (title: string) => void;
  onEnter: () => void;
}) => {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Not every browser grows a text area with its text, so the height is set from the text.
  useLayoutEffect(() => {
    const field = ref.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [value]);

  useLayoutEffect(() => {
    if (startHere) ref.current?.focus();
  }, [startHere]);

  /**
   * Moves on when Enter is pressed, but not while Enter is choosing a word in an input method.
   * @param event - The key press.
   */
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onEnter();
  };

  return (
    <textarea
      ref={ref}
      rows={1}
      aria-label="Title"
      value={value}
      readOnly={readOnly}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value.replace(/\s*\n\s*/g, " "))}
      onKeyDown={handleKeyDown}
      enterKeyHint="next"
      className="placeholder:text-muted-foreground block w-full resize-none overflow-hidden bg-transparent text-[2.125rem] leading-[1.15] tracking-[-0.02em] outline-none [font-family:var(--theme-display)] [font-weight:var(--theme-heading-weight)]"
    />
  );
};
