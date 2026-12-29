import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ComingSoonProvider, useComingSoon } from "./use-coming-soon";

describe("useComingSoon", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const render = () => renderHook(() => useComingSoon(), { wrapper: ComingSoonProvider });

  it("is hidden until shown", () => {
    expect(render().result.current.visible).toBe(false);
  });

  it("shows the notice and hides it after 3 seconds", () => {
    const { result } = render();
    act(() => result.current.show());
    expect(result.current.visible).toBe(true);

    act(() => {
      vi.advanceTimersByTime(2999);
    });
    expect(result.current.visible).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.visible).toBe(false);
  });

  it("restarts the 3 seconds when shown again", () => {
    const { result } = render();
    act(() => result.current.show());
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    act(() => result.current.show());
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.visible).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.visible).toBe(false);
  });

  it("clears its timer on unmount", () => {
    const { result, unmount } = render();
    act(() => result.current.show());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("throws a clear error when used outside the provider", () => {
    expect(() => renderHook(() => useComingSoon())).toThrow(/ComingSoonProvider/);
  });
});
