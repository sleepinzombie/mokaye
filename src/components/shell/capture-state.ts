/**
 * @file Whether the capture sheet is open, what is typed in it and what was last added. It is kept outside the screens,
 * so that a note is not lost by closing the sheet or going to another screen.
 */

"use client";

import { useSyncExternalStore } from "react";

import type { Captured, Destination } from "@/lib/pages/capture";

/** The state of capture. */
export type CaptureState = {
  open: boolean;
  /** What is typed and not saved yet. */
  text: string;
  /** Where it will go. */
  to: Destination;
  /** What was just added, while it can be undone. */
  added: Captured | null;
  /** Why the last save did not work. */
  problem: string;
};

const START: CaptureState = { open: false, text: "", to: "inbox", added: null, problem: "" };

let state = START;
const listeners = new Set<() => void>();

/**
 * Changes some of the state.
 * @param next - What changed.
 */
export const setCapture = (next: Partial<CaptureState>): void => {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
};

/**
 * Opens the sheet.
 */
export const openCapture = (): void => setCapture({ open: true, problem: "" });

/**
 * Calls a function when the state changes.
 * @param listener - What to call.
 * @returns A function that stops the calls.
 */
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/**
 * Gives the state.
 * @returns It.
 */
const read = (): CaptureState => state;

/**
 * Gives the state where there is nothing to remember.
 * @returns The state at the start.
 */
const atStart = (): CaptureState => START;

/**
 * Follows the state of capture.
 * @returns It.
 */
export const useCaptureState = (): CaptureState => useSyncExternalStore(subscribe, read, atStart);
