/**
 * @file The button in the middle of the phone's bottom bar that opens the capture sheet.
 */

"use client";

import { Plus } from "lucide-react";

import { openCapture } from "@/components/shell/capture-state";
import { IconButton } from "@/components/ui/icon-button/icon-button";

/**
 * Renders the button.
 * @returns The button.
 */
export const BarCapture = () => (
  <IconButton
    icon={Plus}
    label="Capture"
    variant="primary"
    shape="round"
    className="my-0.5 self-center"
    onClick={openCapture}
  />
);
