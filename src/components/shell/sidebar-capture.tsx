/**
 * @file The button at the top of the sidebar that opens the capture sheet, with its keyboard shortcut.
 */

"use client";

import { Plus } from "lucide-react";

import { openCapture } from "@/components/shell/capture-state";
import { Button } from "@/components/ui/button/button";

/**
 * Renders the button.
 * @returns The button.
 */
export const SidebarCapture = () => (
  <Button
    size="sm"
    icon={Plus}
    className="mb-2 w-full"
    aria-keyshortcuts="Meta+Shift+I Control+Shift+I"
    onClick={openCapture}
  >
    Capture
    <span aria-hidden className="text-muted-foreground ml-auto text-[12px]">
      ⌘⇧I
    </span>
  </Button>
);
