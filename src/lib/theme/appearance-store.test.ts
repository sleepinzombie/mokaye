/**
 * @file Tests for reading, changing and hearing about the saved appearance choices.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  choicesFrom,
  fromSnapshot,
  readSnapshot,
  saveChoice,
  subscribeChoices,
  toSnapshot,
} from "@/lib/theme/appearance-store";

/**
 * Stands in for the browser's storage and event target.
 * @param stored - What is saved to begin with.
 * @returns The stored values and the target's listeners.
 */
const stubBrowser = (stored: Record<string, string> = {}) => {
  const target = new EventTarget();
  vi.stubGlobal("localStorage", {
    getItem: vi.fn((key: string) => stored[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      stored[key] = value;
    }),
  });
  vi.stubGlobal("addEventListener", target.addEventListener.bind(target));
  vi.stubGlobal("removeEventListener", target.removeEventListener.bind(target));
  vi.stubGlobal("dispatchEvent", target.dispatchEvent.bind(target));
  return { stored, target };
};

afterEach(() => vi.unstubAllGlobals());

describe("choicesFrom", () => {
  it("falls back to the defaults for anything missing or unknown", () => {
    expect(choicesFrom(() => null)).toEqual({
      mode: "system",
      theme: "paper",
      accent: null,
      width: "comfortable",
    });
    const unknown = choicesFrom(() => "purple");
    expect(unknown).toEqual({
      mode: "system",
      theme: "paper",
      accent: null,
      width: "comfortable",
    });
  });

  it("keeps the values it knows", () => {
    const values: Record<string, string> = {
      "mokaye:theme": "dark",
      "mokaye:theme-name": "studio",
      "mokaye:accent": "emerald",
      "mokaye:width": "full",
    };
    expect(choicesFrom((key) => values[key] ?? null)).toEqual({
      mode: "dark",
      theme: "studio",
      accent: "emerald",
      width: "full",
    });
  });
});

describe("snapshots", () => {
  it("read back as the choices they were made from", () => {
    const choices = { mode: "light", theme: "studio", accent: null, width: "wide" } as const;
    expect(fromSnapshot(toSnapshot(choices))).toEqual(choices);
  });
});

describe("saveChoice", () => {
  it("saves the value and tells this tab, and the snapshot then shows it", () => {
    const { stored } = stubBrowser();
    const heard = vi.fn();
    const stop = subscribeChoices(heard);
    saveChoice("theme", "studio");
    expect(stored["mokaye:theme-name"]).toBe("studio");
    expect(heard).toHaveBeenCalledTimes(1);
    expect(readSnapshot()).toBe("system|studio||comfortable");
    stop();
    saveChoice("accent", "blue");
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("tells nobody when storage cannot be written", () => {
    stubBrowser();
    vi.stubGlobal("localStorage", {
      getItem: vi.fn(() => null),
      setItem: vi.fn(() => {
        throw new Error("full");
      }),
    });
    const heard = vi.fn();
    subscribeChoices(heard);
    saveChoice("mode", "dark");
    expect(heard).not.toHaveBeenCalled();
  });
});

describe("subscribeChoices", () => {
  it("hears a change made in another tab, and storage being cleared, but not unrelated keys", () => {
    const { target } = stubBrowser();
    const heard = vi.fn();
    subscribeChoices(heard);
    /**
     * Sends a storage event for a key, as another tab's change would.
     * @param key - The key that changed, or null when everything was cleared.
     */
    const send = (key: string | null) => {
      const event = new Event("storage") as Event & { key: string | null };
      event.key = key;
      target.dispatchEvent(event);
    };
    send("mokaye:accent");
    send(null);
    send("something-else");
    expect(heard).toHaveBeenCalledTimes(2);
  });
});
