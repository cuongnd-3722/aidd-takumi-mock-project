import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePolling } from "./use-polling";

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("usePolling", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibility("visible");
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("calls back on every interval, not before", () => {
    const callback = vi.fn();
    renderHook(() => usePolling(callback, 30_000));
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30_000);
    expect(callback).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    expect(callback).toHaveBeenCalledTimes(3);
  });

  it("pauses while the tab is hidden and catches up when it shows again", () => {
    const callback = vi.fn();
    renderHook(() => usePolling(callback, 30_000));
    setVisibility("hidden");
    vi.advanceTimersByTime(120_000);
    expect(callback).not.toHaveBeenCalled();
    setVisibility("visible");
    expect(callback).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(30_000);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it("does not start when mounted in a hidden tab", () => {
    setVisibility("hidden");
    const callback = vi.fn();
    renderHook(() => usePolling(callback, 30_000));
    vi.advanceTimersByTime(90_000);
    expect(callback).not.toHaveBeenCalled();
  });

  it("uses the latest callback and stops after unmount", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender, unmount } = renderHook(
      ({ callback }) => usePolling(callback, 30_000),
      { initialProps: { callback: first } },
    );
    rerender({ callback: second });
    vi.advanceTimersByTime(30_000);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    unmount();
    vi.advanceTimersByTime(90_000);
    setVisibility("visible");
    expect(second).toHaveBeenCalledTimes(1);
  });
});
