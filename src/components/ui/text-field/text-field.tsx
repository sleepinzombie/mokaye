/**
 * @file A short line of text to type, with its name above it and an optional hint below.
 */

"use client";

import { useId } from "react";

/**
 * Renders a text field.
 * @param props - The component props.
 * @param props.label - What it is for.
 * @param props.value - Its text.
 * @param props.hint - A quieter line under it.
 * @param props.maxLength - The most that can be typed.
 * @param props.onChange - Called with the text after every edit.
 * @param props.onBlur - Called when the cursor leaves it.
 * @returns The field.
 * @example
 * <TextField label="Device name" value={name} onChange={setName} />
 */
export const TextField = ({
  label,
  value,
  hint,
  maxLength,
  onChange,
  onBlur,
}: {
  label: string;
  value: string;
  hint?: string;
  maxLength?: number;
  onChange: (value: string) => void;
  onBlur?: () => void;
}) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5 py-3">
      <label htmlFor={id} className="text-[15px]">
        {label}
      </label>
      <input
        id={id}
        value={value}
        maxLength={maxLength}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className="border-border bg-background h-11 w-full rounded-md border px-3 text-[16px]"
      />
      {hint && (
        <p id={`${id}-hint`} className="text-muted-foreground text-[13px]">
          {hint}
        </p>
      )}
    </div>
  );
};
