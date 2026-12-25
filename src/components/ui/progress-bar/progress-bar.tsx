/**
 * @file A bar that shows how far something has got, or that it is under way when how far is not known.
 * It is a progress bar for assistive technology, with a name and, when known, a value and a maximum.
 */

/**
 * Renders a progress bar.
 * @param props - The component props.
 * @param props.label - What is progressing, read out as the bar's name.
 * @param props.value - How much is done. Leave it out while that is not known.
 * @param props.max - How much there is in all.
 * @returns The bar.
 * @example
 * <ProgressBar label="Download progress" value={142} max={214} />
 */
export const ProgressBar = ({
  label,
  value,
  max,
}: {
  label: string;
  value?: number;
  max?: number;
}) => {
  const known = value !== undefined && max !== undefined && max > 0;
  const percent = known ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={known ? max : undefined}
      aria-valuenow={known ? value : undefined}
      className="bg-muted h-2 w-full overflow-hidden rounded-full"
    >
      {known ? (
        <div
          className="bg-primary h-full rounded-full transition-[width] duration-(--duration-base)"
          style={{ width: `${percent}%` }}
        />
      ) : (
        <div className="bg-primary h-full w-1/3 animate-[mokaye-indeterminate_1.4s_ease-in-out_infinite] rounded-full" />
      )}
    </div>
  );
};
