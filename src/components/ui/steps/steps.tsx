/**
 * @file A row of numbered steps that shows where someone is in a short sequence: the steps done, the
 * one they are on and the ones to come. The one they are on is marked for assistive technology too.
 */

import { Check } from "lucide-react";

/**
 * Renders the steps of a sequence.
 * @param props - The component props.
 * @param props.label - What the sequence is, read out as the list's name.
 * @param props.steps - The names of the steps, in order.
 * @param props.current - The index of the step that is under way.
 * @returns The steps.
 * @example
 * <Steps label="Setting up" steps={["Choose", "Set up", "Download"]} current={1} />
 */
export const Steps = ({
  label,
  steps,
  current,
}: {
  label: string;
  steps: readonly string[];
  current: number;
}) => (
  <ol aria-label={label} className="flex items-center gap-2 text-[13px]">
    {steps.map((step, index) => {
      const done = index < current;
      const active = index === current;
      return (
        <li
          key={step}
          aria-current={active ? "step" : undefined}
          className="flex items-center gap-2"
        >
          <span
            className={`flex size-5 items-center justify-center rounded-full text-[11px] font-semibold ${
              done || active
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {done ? <Check aria-hidden size={12} strokeWidth={3} /> : index + 1}
          </span>
          <span className={active ? "text-foreground font-medium" : "text-muted-foreground"}>
            {step}
            {done && <span className="sr-only"> (done)</span>}
          </span>
          {index < steps.length - 1 && <span aria-hidden className="bg-border h-px w-4" />}
        </li>
      );
    })}
  </ol>
);
