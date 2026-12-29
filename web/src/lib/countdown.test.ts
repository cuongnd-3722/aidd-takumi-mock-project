import { describe, expect, it, vi } from "vitest";
import { currentTimeMs, getCountdown } from "./countdown";

const TARGET = "2025-12-26T18:30:00+07:00";
const at = (iso: string) => new Date(iso);

describe("getCountdown", () => {
  it("returns zero-padded days, hours and minutes before the event", () => {
    expect(getCountdown(TARGET, at("2025-12-21T15:23:00+07:00"))).toEqual({
      days: "05",
      hours: "03",
      minutes: "07",
      isPast: false,
    });
  });

  it("drops leftover seconds instead of rounding up", () => {
    expect(getCountdown(TARGET, at("2025-12-26T18:28:30+07:00"))).toEqual({
      days: "00",
      hours: "00",
      minutes: "01",
      isPast: false,
    });
  });

  it("keeps counting inside the final minute", () => {
    expect(getCountdown(TARGET, at("2025-12-26T18:29:30+07:00"))).toEqual({
      days: "00",
      hours: "00",
      minutes: "00",
      isPast: false,
    });
  });

  it("shows more than 99 days without truncating", () => {
    expect(getCountdown(TARGET, at("2025-08-01T18:30:00+07:00")).days).toBe("147");
  });

  it("is past exactly at the event time", () => {
    expect(getCountdown(TARGET, at(TARGET))).toEqual({
      days: "00",
      hours: "00",
      minutes: "00",
      isPast: true,
    });
  });

  it("never goes negative after the event", () => {
    expect(getCountdown(TARGET, at("2026-12-29T09:00:00+07:00"))).toEqual({
      days: "00",
      hours: "00",
      minutes: "00",
      isPast: true,
    });
  });

  it.each([undefined, "", "not-a-date", "26/12/2025"])(
    "treats a missing or malformed target (%s) as past without throwing",
    (target) => {
      expect(getCountdown(target, at("2025-01-01T00:00:00Z"))).toEqual({
        days: "00",
        hours: "00",
        minutes: "00",
        isPast: true,
      });
    },
  );
});

describe("currentTimeMs", () => {
  it("returns the clock time in milliseconds", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-12-26T00:00:00Z"));
    expect(currentTimeMs()).toBe(Date.parse("2025-12-26T00:00:00Z"));
    vi.useRealTimers();
  });
});
