/**
 * @file Tests for wiping the device: every kind of storage is emptied, and one that fails does not
 * stop the others.
 */

import { describe, expect, it, vi } from "vitest";

import { wipeDevice, type WipeTargets } from "./wipe-device";

describe("wipeDevice", () => {
  it("empties every kind of storage", async () => {
    const targets = {
      localStorage: { clear: vi.fn() },
      sessionStorage: { clear: vi.fn() },
      indexedDB: {
        databases: vi.fn(async () => [{ name: "notes" }, { name: "search" }, {}]),
        deleteDatabase: vi.fn(),
      },
      caches: { keys: vi.fn(async () => ["shell"]), delete: vi.fn(async () => true) },
      serviceWorker: {
        getRegistrations: vi.fn(async () => [{ unregister: vi.fn(async () => true) }]),
      },
    } satisfies WipeTargets;

    expect(await wipeDevice(targets)).toBe(true);
    expect(targets.localStorage.clear).toHaveBeenCalled();
    expect(targets.sessionStorage.clear).toHaveBeenCalled();
    expect(targets.indexedDB.deleteDatabase.mock.calls).toEqual([["notes"], ["search"]]);
    expect(targets.caches.delete).toHaveBeenCalledWith("shell");
  });

  it("carries on when one step fails, and says so", async () => {
    const sessionStorage = { clear: vi.fn() };
    const failed = await wipeDevice({
      localStorage: {
        clear: vi.fn(() => {
          throw new Error("blocked");
        }),
      },
      sessionStorage,
    });
    expect(failed).toBe(false);
    expect(sessionStorage.clear).toHaveBeenCalled();
  });

  it("does nothing, successfully, where the browser has no storage APIs", async () => {
    expect(await wipeDevice({})).toBe(true);
  });
});
