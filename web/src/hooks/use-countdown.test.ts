import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCountdown } from "./use-countdown";

const TARGET = "2025-12-26T18:30:00+07:00";

describe("useCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the time left and moves to the next minute as time passes", () => {
    vi.setSystemTime(new Date("2025-12-26T18:27:30+07:00"));
    const { result } = renderHook(() => useCountdown(TARGET));
    expect(result.current).toEqual({ days: "00", hours: "00", minutes: "02", isPast: false });

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.minutes).toBe("01");
  });

  it("turns past once the event time is reached", () => {
    vi.setSystemTime(new Date("2025-12-26T18:29:30+07:00"));
    const { result } = renderHook(() => useCountdown(TARGET));
    expect(result.current.isPast).toBe(false);

    act(() => {
      vi.advanceTimersByTime(31_000);
    });
    expect(result.current).toEqual({ days: "00", hours: "00", minutes: "00", isPast: true });
  });

  it("is past from the start when the target is missing", () => {
    vi.setSystemTime(new Date("2025-01-01T00:00:00Z"));
    const { result } = renderHook(() => useCountdown(undefined));
    expect(result.current).toEqual({ days: "00", hours: "00", minutes: "00", isPast: true });
  });

  it("starts from the time the server rendered with, then catches up with the clock", () => {
    vi.setSystemTime(new Date("2025-12-26T18:27:30+07:00"));
    const serverNow = Date.parse("2025-12-26T18:20:30+07:00");
    const { result } = renderHook(() => useCountdown(TARGET, serverNow));
    expect(result.current.minutes).toBe("09");

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.minutes).toBe("02");
  });

  it("stops ticking after unmount", () => {
    vi.setSystemTime(new Date("2025-12-20T00:00:00+07:00"));
    const { unmount } = renderHook(() => useCountdown(TARGET));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
