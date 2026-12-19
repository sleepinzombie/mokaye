/**
 * @file The button styles the repository-choice screens share.
 */

const BASE = "flex h-11 items-center justify-center rounded-md px-5 text-[15px]";

/** The one main action of a screen. */
export const PRIMARY_ACTION = `${BASE} bg-primary text-primary-foreground hover:bg-primary-hover font-medium`;

/** A quieter action beside or under the main one. */
export const SECONDARY_ACTION = `${BASE} border-border hover:bg-accent text-foreground border`;
