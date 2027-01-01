/**
 * @file A few lines of text to type, with its name for screen readers and an optional hint below.
 */

"use client";

import { useId, type KeyboardEventHandler } from "react";

/**
 * Renders a text area. It takes the focus when the sheet it is in opens.
 * @param props - The component props.
 * @param props.label - What it is for.
 * @param props.value - Its text.
 * @param props.placeholder - What shows while it is empty.
 * @param props.hint - A quieter line under it.
 * @param props.onChange - Called with the text after every edit.
 * @param props.onKeyDown - Called when a key is pressed in it.
 * @returns The field.
 * @example
 * <TextArea label="Note" value={text} onChange={setText} />
 */
export const TextArea = ({
  label,
  value,
  placeholder,
  hint,
  onChange,
  onKeyDown,
}: {
  label: string;
  value: string;
  placeholder?: string;
  hint?: string;
  onChange: (value: string) => void;
  onKeyDown?: KeyboardEventHandler<HTMLTextAreaElement>;
}) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <textarea
        data-autofocus
        aria-label={label}
        aria-describedby={hint ? id : undefined}
        value={value}
        placeholder={placeholder}
        rows={4}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        className="border-border bg-background w-full resize-none rounded-md border px-3 py-2 text-[16px]"
      />
      {hint && (
        <p id={id} className="text-muted-foreground text-[13px]">
          {hint}
        </p>
      )}
    </div>
  );
};
