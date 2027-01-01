/**
 * @file The one line shown while a step of choosing the repository only waits.
 */

/** What shows before anything is known. */
export const LOOKING = "Looking for your repositories…";

/**
 * Renders the line, announced to screen readers when it changes.
 * @param props - The component props.
 * @param props.children - What is happening.
 * @returns The line.
 */
export const StatusLine = ({ children }: { children: React.ReactNode }) => (
  <p
    role="status"
    className="text-muted-foreground flex flex-1 items-center justify-center text-[15px]"
  >
    {children}
  </p>
);
