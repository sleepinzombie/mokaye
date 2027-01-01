/**
 * @file The names under which text can be waiting in the browser's local storage. They are kept apart from the code that
 * handles the text, so checking for them loads none of it.
 */

/** Where the old scratch page kept its text. */
export const SCRATCH_KEY = "mokaye:scratch-page";

/** What the name of an edit left by a closing tab starts with. */
export const UNSAVED_PREFIX = "mokaye:unsaved:";
