/**
 * @file Tests for noticing a waiting service worker, with fake registrations.
 */

import { describe, expect, it, vi } from "vitest";

import {
  applyWaitingUpdate,
  SKIP_WAITING_MESSAGE,
  watchForUpdate,
  type WorkerLike,
} from "./watch-update";

/**
 * Builds a fake worker. An `EventTarget` already adds and removes listeners the way a worker does.
 * @param state - Its first state.
 * @returns The worker.
 */
const fakeWorker = (state: string) =>
  Object.assign(new EventTarget(), { state, postMessage: vi.fn() });

/**
 * Builds a fake registration.
 * @param waiting - A worker already waiting, if any.
 * @returns The registration.
 */
const fakeRegistration = (waiting: WorkerLike | null = null) =>
  Object.assign(new EventTarget(), { waiting, installing: null as WorkerLike | null });

/**
 * Announces a new worker that is installing.
 * @param registration - The registration.
 * @param worker - The worker.
 */
const announce = (registration: ReturnType<typeof fakeRegistration>, worker: WorkerLike): void => {
  registration.installing = worker;
  registration.dispatchEvent(new Event("updatefound"));
};

/**
 * Moves a worker to another state and tells its listeners.
 * @param worker - The worker.
 * @param next - Its new state.
 */
const change = (worker: ReturnType<typeof fakeWorker>, next: string): void => {
  worker.state = next;
  worker.dispatchEvent(new Event("statechange"));
};

describe("watchForUpdate", () => {
  it("reports a worker that is already waiting while an older one controls the page", () => {
    const onWaiting = vi.fn();
    watchForUpdate(fakeRegistration(fakeWorker("installed")), () => true, onWaiting);
    expect(onWaiting).toHaveBeenCalledTimes(1);
  });

  it("reports a new worker once it has installed", () => {
    const registration = fakeRegistration();
    const onWaiting = vi.fn();
    watchForUpdate(registration, () => true, onWaiting);
    const next = fakeWorker("installing");
    announce(registration, next);
    change(next, "installing");
    expect(onWaiting).not.toHaveBeenCalled();
    change(next, "installed");
    expect(onWaiting).toHaveBeenCalledTimes(1);
  });

  it("does not report the first worker, which no older worker controls", () => {
    const registration = fakeRegistration();
    const onWaiting = vi.fn();
    watchForUpdate(registration, () => false, onWaiting);
    const first = fakeWorker("installing");
    announce(registration, first);
    change(first, "installed");
    expect(onWaiting).not.toHaveBeenCalled();
  });

  it("stops reporting after it is stopped", () => {
    const registration = fakeRegistration();
    const onWaiting = vi.fn();
    const stop = watchForUpdate(registration, () => true, onWaiting);
    const next = fakeWorker("installing");
    announce(registration, next);
    stop();
    change(next, "installed");
    announce(registration, fakeWorker("installing"));
    expect(onWaiting).not.toHaveBeenCalled();
  });
});

describe("applyWaitingUpdate", () => {
  it("tells the waiting worker to take over", () => {
    const waiting = fakeWorker("installed");
    expect(applyWaitingUpdate({ waiting })).toBe(true);
    expect(waiting.postMessage).toHaveBeenCalledWith(SKIP_WAITING_MESSAGE);
  });

  it("does nothing when no worker is waiting", () => {
    expect(applyWaitingUpdate({ waiting: null })).toBe(false);
  });
});
