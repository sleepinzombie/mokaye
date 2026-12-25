/**
 * @file The shapes of what the Settings screen is given. The screen itself only draws; the page that
 * wires the hooks builds these, and the screenshot tool builds them from made-up values.
 */

/** A button that asks first, then does something that cannot be undone. */
export type Confirmable = {
  /** Whether the owner has pressed the first button and is being asked to confirm. */
  confirming: boolean;
  /** Whether the action is under way. */
  busy: boolean;
  /** What went wrong, or null. */
  error: string | null;
  /** Asks the owner to confirm. */
  onAsk: () => void;
  /** Takes the question back. */
  onCancel: () => void;
  /** Does it. */
  onConfirm: () => void;
};

/** What the Account section is given. */
export type AccountProps = {
  /** The signed-in login, or null when it is not known. */
  login: string | null;
  /** Whether sign-out is under way. */
  busy: boolean;
  /** What went wrong, or null. */
  error: string | null;
  /** Signs out and keeps what is on this device. */
  onSignOut: () => void;
};

/**
 * Gathers the state of an action that asks first.
 * @param confirming - Whether it is asking.
 * @param busy - Whether it is under way.
 * @param error - What went wrong, or null.
 * @param onAsk - Asks the owner to confirm.
 * @param onCancel - Takes the question back.
 * @param onConfirm - Does it.
 * @returns The state.
 */
export const confirmable = (
  confirming: boolean,
  busy: boolean,
  error: string | null,
  onAsk: () => void,
  onCancel: () => void,
  onConfirm: () => void,
): Confirmable => ({ confirming, busy, error, onAsk, onCancel, onConfirm });

/**
 * Gathers what the Account section is given.
 * @param login - The signed-in login, or null.
 * @param busy - Whether sign-out is under way.
 * @param error - What went wrong, or null.
 * @param onSignOut - Signs out and keeps what is on this device.
 * @returns The state.
 */
export const accountProps = (
  login: string | null,
  busy: boolean,
  error: string | null,
  onSignOut: () => void,
): AccountProps => ({ login, busy, error, onSignOut });
