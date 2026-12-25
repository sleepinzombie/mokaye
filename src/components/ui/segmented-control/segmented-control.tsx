/**
 * @file A choice of one among a few short options, drawn as a row of segments. It is a group of native
 * radio buttons, so the arrow keys move between the options and a screen reader reads it as a group.
 */

import { useId } from "react";
import type { LucideIcon } from "lucide-react";

/** One option of a segmented control. */
export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  icon?: LucideIcon;
};

/**
 * Renders a segmented control.
 * @param props - The component props.
 * @param props.label - What is being chosen, shown above the segments and read as the group's name.
 * @param props.value - The chosen option's value.
 * @param props.options - The options, in order.
 * @param props.onChange - Called with the value of the option that was chosen.
 * @returns The control.
 * @example
 * <SegmentedControl label="Mode" value={mode} options={MODE_OPTIONS} onChange={setMode} />
 */
export const SegmentedControl = <T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
}) => {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-muted-foreground mb-2 text-[13px] font-medium">{label}</legend>
      <div className="bg-muted inline-flex w-full gap-1 rounded-lg p-1 sm:w-auto">
        {options.map(({ value: optionValue, label: text, icon: Icon }) => (
          <label key={optionValue} className="relative flex-1 sm:flex-none">
            <input
              type="radio"
              name={name}
              value={optionValue}
              checked={value === optionValue}
              onChange={() => onChange(optionValue)}
              className="peer sr-only"
            />
            <span className="text-muted-foreground peer-checked:bg-background peer-checked:text-foreground peer-focus-visible:outline-ring flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md px-4 text-[14px] font-medium transition-colors duration-(--duration-fast) peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
              {Icon && <Icon aria-hidden size={16} strokeWidth={1.75} />}
              {text}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};
