/**
 * @file Capture as the shell holds it, on every screen: the keyboard shortcut, the sheet and the offer to undo. The
 * sheet is not loaded when it is asked for, because a phone only opens its keyboard for a field that is there when the
 * button is pressed. The code that writes the note is, when a note is saved, from the copy the app keeps for opening
 * with no network.
 */

"use client";

import { useEffect } from "react";

import { CaptureSheet } from "@/components/shell/capture-sheet";
import { openCapture, setCapture, useCaptureState } from "@/components/shell/capture-state";
import { Toast } from "@/components/ui/toast/toast";
import type { Captured, Destination } from "@/lib/pages/capture";

/**
 * Loads the code that writes notes.
 * @returns It, with the database.
 */
const load = () => Promise.all([import("@/lib/pages/capture"), import("@/lib/store/db")]);

/**
 * Keeps the note and closes the sheet. The note stays in the sheet when it cannot be stored.
 * @param text - The note.
 * @param to - Where it goes.
 */
const save = async (text: string, to: Destination): Promise<void> => {
  try {
    const [{ capture, captureToInbox }, { getDatabase }] = await load();
    const added = await (to === "inbox" ? captureToInbox : capture)(getDatabase(), text);
    setCapture({ open: false, text: "", to: "inbox", added, problem: "" });
  } catch {
    setCapture({ problem: "Could not save on this device. Your note is still here." });
  }
};

/**
 * Takes the note out again.
 * @param added - What was added.
 */
const undo = async (added: Captured): Promise<void> => {
  setCapture({ added: null });
  const [{ undoCapture }, { getDatabase }] = await load();
  await undoCapture(getDatabase(), added);
};

/**
 * Opens the sheet on Command or Control, Shift and I.
 * @param event - A key press.
 */
const shortcut = (event: KeyboardEvent): void => {
  if (!(event.metaKey || event.ctrlKey) || !event.shiftKey || event.code !== "KeyI") return;
  event.preventDefault();
  openCapture();
};

/**
 * Renders what capture shows.
 * @returns The sheet while it is open, and the offer to undo after a note was added.
 */
export const Capture = () => {
  const { open, text, to, added, problem } = useCaptureState();

  useEffect(() => {
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <>
      {open && (
        <CaptureSheet
          text={text}
          to={to}
          problem={problem}
          onChoose={(next) => setCapture({ to: next })}
          onChange={(next) => setCapture({ text: next })}
          onSave={() => void save(text, to)}
          onClose={() => setCapture({ open: false })}
        />
      )}
      {added && (
        <Toast
          message={added.to === "inbox" ? "Saved to Inbox" : "Added to today"}
          action="Undo"
          onAction={() => void undo(added)}
          onClose={() => setCapture({ added: null })}
        />
      )}
    </>
  );
};
