/**
 * @file Choosing a page's icon: a field for an emoji from the device's own keyboard, a few to start from, and a way to
 * remove it. No emoji picker is downloaded.
 */

"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button/button";
import { TextField } from "@/components/ui/text-field/text-field";
import { emojiIn } from "@/lib/pages/icon";

const SUGGESTIONS = ["📝", "📌", "💡", "✅", "📅", "📚", "🏠", "✈️", "🍽️", "🎁", "🎯", "💰"];

/**
 * Renders the choice.
 * @param props - The component props.
 * @param props.icon - The page's icon now, if it has one.
 * @param props.onPick - Called with an emoji, or an empty string to remove the icon.
 * @returns The field, the suggestions and the remove button.
 */
export const IconPicker = ({
  icon,
  onPick,
}: {
  icon: string | null;
  onPick: (icon: string) => void;
}) => {
  const [typed, setTyped] = useState("");

  /**
   * Takes the first emoji that arrives in the field.
   * @param text - What the field holds.
   */
  const type = (text: string): void => {
    const emoji = emojiIn(text);
    if (emoji) onPick(emoji);
    else setTyped(text);
  };
  return (
    <>
      <TextField
        label="Emoji"
        hint="Type or paste one from your keyboard."
        value={typed}
        onChange={type}
      />
      <ul aria-label="Suggestions" className="grid grid-cols-6 justify-items-center gap-1">
        {SUGGESTIONS.map((emoji) => (
          <li key={emoji}>
            <Button
              variant="ghost"
              size="square"
              pressed={emoji === icon}
              onClick={() => onPick(emoji)}
            >
              <span className="text-[22px]">{emoji}</span>
            </Button>
          </li>
        ))}
      </ul>
      {icon && (
        <Button variant="ghost" align="start" icon={Trash2} onClick={() => onPick("")}>
          Remove icon
        </Button>
      )}
    </>
  );
};
