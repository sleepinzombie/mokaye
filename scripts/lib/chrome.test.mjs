/**
 * @file Tests for the connection to Chrome, with a stand-in for the socket.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { COMMAND_TIMEOUT, connect } from "./chrome.mjs";

/** A socket that opens at once and keeps what is sent, answering only when a test says so. */
class Socket extends EventTarget {
  static last;
  sent = [];
  // It opens a moment later, as a real socket does.
  opening = queueMicrotask(() => {
    Socket.last = this;
    this.dispatchEvent(new Event("open"));
  });

  /**
   * Keeps a command.
   * @param {string} data - The command.
   * @returns {number} How many are kept.
   */
  send = (data) => this.sent.push(JSON.parse(data));

  /**
   * Answers a command.
   * @param {number} id - Which.
   * @param {object} result - What it returns.
   * @returns {boolean} That it was delivered.
   */
  answer = (id, result) =>
    this.dispatchEvent(
      Object.assign(new Event("message"), { data: JSON.stringify({ id, result }) }),
    );
}

beforeEach(() => {
  vi.stubGlobal("WebSocket", Socket);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a command to Chrome", () => {
  it("fails when it gets no answer, and a late answer changes nothing", async () => {
    const browser = await connect("ws://chrome");
    const result = expect(browser.send("Runtime.evaluate")).rejects.toThrow(
      "Runtime.evaluate: Chrome did not answer",
    );
    await vi.advanceTimersByTimeAsync(COMMAND_TIMEOUT);
    await result;
    expect(() => Socket.last.answer(1, {})).not.toThrow();
  });

  it("returns the answer and leaves no timer behind", async () => {
    const browser = await connect("ws://chrome");
    const result = browser.send("Page.enable");
    Socket.last.answer(1, { done: true });
    expect(await result).toEqual({ done: true });
    expect(vi.getTimerCount()).toBe(0);
  });
});
