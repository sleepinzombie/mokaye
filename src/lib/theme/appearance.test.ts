/**
 * @file Tests for how saved choices become the appearance on screen.
 */

import { describe, expect, it, vi } from "vitest";

import { applyAppearance, resolveAppearance } from "@/lib/theme/appearance";

describe("resolveAppearance", () => {
  it("uses Paper, its accent and the system's mode when nothing is saved", () => {
    expect(resolveAppearance({}, false)).toEqual({
      theme: "paper",
      dark: false,
      accent: "terracotta",
      width: "comfortable",
    });
    expect(resolveAppearance({}, true)).toEqual({
      theme: "paper",
      dark: true,
      accent: "terracotta",
      width: "comfortable",
    });
  });

  it("gives each theme its own accent until one is chosen", () => {
    expect(resolveAppearance({ theme: "studio" }, false).accent).toBe("indigo");
    expect(resolveAppearance({ theme: "studio", accent: "emerald" }, false).accent).toBe("emerald");
    expect(resolveAppearance({ theme: "paper", accent: "indigo" }, false).accent).toBe("indigo");
  });

  it("follows the system only in system mode", () => {
    expect(resolveAppearance({ mode: "light" }, true).dark).toBe(false);
    expect(resolveAppearance({ mode: "dark" }, false).dark).toBe(true);
    expect(resolveAppearance({ mode: "system" }, true).dark).toBe(true);
  });

  it("ignores a value the app does not know", () => {
    expect(resolveAppearance({ mode: "sepia", theme: "glass", accent: "pink" }, true)).toEqual({
      theme: "paper",
      dark: true,
      accent: "terracotta",
      width: "comfortable",
    });
    expect(resolveAppearance({ mode: null, theme: null, accent: null }, false).theme).toBe("paper");
    expect(resolveAppearance({ width: "huge" }, false).width).toBe("comfortable");
    expect(resolveAppearance({ width: "full" }, false).width).toBe("full");
  });
});

describe("applyAppearance", () => {
  it("sets the class, the attributes and every theme-color tag", () => {
    const toggle = vi.fn();
    const setAttribute = vi.fn();
    const setMeta = vi.fn();
    const doc = {
      documentElement: { classList: { toggle }, setAttribute },
      querySelectorAll: vi.fn(() => [{ setAttribute: setMeta }, { setAttribute: setMeta }]),
    } as unknown as Document;
    applyAppearance(doc, { theme: "studio", dark: true, accent: "blue", width: "wide" });
    expect(toggle).toHaveBeenCalledWith("dark", true);
    expect(setAttribute).toHaveBeenCalledWith("data-theme", "studio");
    expect(setAttribute).toHaveBeenCalledWith("data-accent", "blue");
    expect(setAttribute).toHaveBeenCalledWith("data-width", "wide");
    expect(setMeta).toHaveBeenCalledTimes(2);
    expect(setMeta).toHaveBeenCalledWith("content", "#111113");
  });
});
