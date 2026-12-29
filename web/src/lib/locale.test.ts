import { describe, expect, it } from "vitest";
import { resolveLocale } from "./locale";

describe("resolveLocale", () => {
  it.each(["vi", "en"] as const)("keeps the supported locale %s", (locale) => {
    expect(resolveLocale(locale)).toBe(locale);
  });

  it.each([undefined, "", "jp", "EN", "vi-VN", "../en"])("falls back to vi for %j", (value) => {
    expect(resolveLocale(value)).toBe("vi");
  });
});
