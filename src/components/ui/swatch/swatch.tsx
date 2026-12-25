/**
 * @file One colour in a group of colours to choose from, drawn as a round swatch. It is a native radio
 * button, so the arrow keys move between the swatches of a group, and its name is read aloud because
 * a colour alone says nothing to a screen reader.
 */

import { Check } from "lucide-react";

/**
 * Renders one swatch. It draws the colour from the accent scale of its own `data-accent`, so it shows
 * its accent whichever accent the page is using.
 * @param props - The component props.
 * @param props.name - The group's name, shared by its swatches.
 * @param props.accent - The accent this swatch stands for, which is also its `value`.
 * @param props.label - The colour's name in words, such as "Terracotta".
 * @param props.checked - Whether this is the chosen colour.
 * @param props.onChange - Called when this colour is chosen.
 * @returns The swatch.
 * @example
 * <Swatch name="accent" accent="emerald" label="Emerald" checked={accent === "emerald"} onChange={choose} />
 */
export const Swatch = ({
  name,
  accent,
  label,
  checked,
  onChange,
}: {
  name: string;
  accent: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) => (
  <label className="relative block" title={label}>
    <input
      type="radio"
      name={name}
      value={accent}
      checked={checked}
      onChange={onChange}
      aria-label={label}
      className="peer sr-only"
    />
    <span
      data-accent={accent}
      className="bg-(--accent-500) text-primary-foreground peer-focus-visible:outline-ring peer-checked:ring-foreground ring-offset-background flex size-9 cursor-pointer items-center justify-center rounded-full ring-offset-2 transition-shadow duration-(--duration-fast) peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4"
    >
      {checked && <Check aria-hidden size={16} strokeWidth={2.5} />}
    </span>
  </label>
);
