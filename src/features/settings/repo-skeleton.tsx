/**
 * @file Placeholder rows for the repository details while they are read from this device. They take
 * the room the real rows will, so the screen does not move when the details appear.
 */

/** How many rows the details have, so the placeholder is as tall. */
const ROWS = 6;

/**
 * Renders the placeholder rows.
 * @returns The rows, to sit inside a list.
 */
export const RepoSkeleton = () => (
  <>
    {Array.from({ length: ROWS }, (_, index) => (
      <li key={index} aria-hidden className="flex min-h-12 items-center justify-between gap-6 py-2">
        <span className="bg-muted h-3.5 w-28 animate-pulse rounded-full" />
        <span className="bg-muted h-3.5 w-36 animate-pulse rounded-full" />
      </li>
    ))}
  </>
);
