/**
 * @file The section of Settings about this device: the name commit messages give it.
 */

"use client";

import { Section } from "@/components/ui/section/section";
import { TextField } from "@/components/ui/text-field/text-field";

/** The device's name and how to change it. */
export type DeviceProps = {
  name: string;
  onChange: (name: string) => void;
  /** Called when the cursor leaves the field, to keep what was typed. */
  onDone: () => void;
};

/**
 * Renders the section.
 * @param props - The component props.
 * @param props.name - The name.
 * @param props.onChange - Called after every edit.
 * @param props.onDone - Called when the cursor leaves the field.
 * @returns The section.
 */
export const DevicePanel = ({ name, onChange, onDone }: DeviceProps) => (
  <Section title="This device" card>
    <TextField
      label="Device name"
      value={name}
      maxLength={40}
      hint="Shown on what you publish from here, and where two devices changed the same words."
      onChange={onChange}
      onBlur={onDone}
    />
  </Section>
);
