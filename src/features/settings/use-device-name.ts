/**
 * @file The hook behind the device name in Settings: it reads the name and keeps what is typed.
 */

"use client";

import { useEffect, useState } from "react";

import type { DeviceProps } from "@/features/settings/device-panel";
import { getDatabase } from "@/lib/store/db";
import { chooseDeviceName, deviceName } from "@/lib/sync/device-name";

/**
 * Follows the device's name.
 * @returns What the section needs. The name is empty until it is read, so the section keeps its place.
 */
export const useDeviceName = (): DeviceProps => {
  const [name, setName] = useState("");

  useEffect(() => {
    void deviceName(getDatabase()).then(setName, () => {});
  }, []);

  /**
   * Keeps the name as it is typed.
   * @param next - The text of the field.
   */
  const onChange = (next: string): void => {
    setName(next);
    void chooseDeviceName(getDatabase(), next);
  };
  /**
   * Shows the guess again when the field was left empty.
   */
  const onDone = (): void => {
    if (name.trim() === "") void deviceName(getDatabase()).then(setName);
  };
  return { name, onChange, onDone };
};
