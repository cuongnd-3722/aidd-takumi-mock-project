import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOAST_DURATION_MS, ToastProvider, useToast } from "./use-toast";

describe("useToast", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  const render = () => renderHook(() => useToast(), { wrapper: ToastProvider });

  it("starts with nothing to show", () => {
    expect(render().result.current.message).toBeNull();
  });

  it("shows a message and hides it after the duration", () => {
    const { result } = render();
    act(() => result.current.show("Saved"));
    expect(result.current.message).toBe("Saved");
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    });
    expect(result.current.message).toBe("Saved");
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.message).toBeNull();
  });

  it("replaces the message and restarts the clock when shown again", () => {
    const { result } = render();
    act(() => result.current.show("First"));
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    act(() => result.current.show("Second"));
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.message).toBe("Second");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.message).toBeNull();
  });

  it("stops its timer on unmount", () => {
    const { result, unmount } = render();
    act(() => result.current.show("Bye"));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("refuses to work outside its provider", () => {
    expect(() => renderHook(() => useToast())).toThrow("useToast must be used inside ToastProvider");
  });
});
