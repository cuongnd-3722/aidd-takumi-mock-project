import { describe, expect, it } from "vitest";
import {
  BADGES,
  canEditKudo,
  parseProfileTab,
  profileHref,
  removedPaths,
  sameMembers,
} from "./profile";

describe("parseProfileTab", () => {
  it("reads the sent tab", () => {
    expect(parseProfileTab("sent")).toBe("sent");
  });

  it.each([
    undefined,
    "",
    "received",
    "SENT",
    "spam",
    ["sent"],
    ["sent", "received"],
  ])("falls back to received for %j", (value) => {
    expect(parseProfileTab(value)).toBe("received");
  });
});

describe("profileHref", () => {
  it("keeps the default tab out of the address", () => {
    expect(profileHref("received")).toBe("/profile");
    expect(profileHref("sent")).toBe("/profile?tab=sent");
  });

  it("round-trips through parseProfileTab", () => {
    for (const tab of ["received", "sent"] as const) {
      const value =
        new URL(profileHref(tab), "http://x").searchParams.get("tab") ??
        undefined;
      expect(parseProfileTab(value)).toBe(tab);
    }
  });
});

describe("canEditKudo", () => {
  it("lets the author edit a public kudo", () => {
    expect(canEditKudo({ isMine: true, status: "public" })).toBe(true);
  });

  it("refuses someone else's kudo and a kudo marked spam", () => {
    expect(canEditKudo({ isMine: false, status: "public" })).toBe(false);
    expect(canEditKudo({ isMine: true, status: "spam" })).toBe(false);
    expect(canEditKudo({ isMine: false, status: "spam" })).toBe(false);
  });
});

describe("removedPaths", () => {
  it("lists what was there before and is gone now, in the original order", () => {
    expect(removedPaths(["a", "b", "c"], ["c", "new"])).toEqual(["a", "b"]);
  });

  it("is empty when nothing was removed", () => {
    expect(removedPaths(["a"], ["b", "a"])).toEqual([]);
    expect(removedPaths([], ["a"])).toEqual([]);
  });
});

describe("sameMembers", () => {
  it("ignores order", () => {
    expect(sameMembers([1, 2, 3], [3, 1, 2])).toBe(true);
    expect(sameMembers([], [])).toBe(true);
  });

  it("sees additions, removals and replacements", () => {
    expect(sameMembers([1, 2], [1, 2, 3])).toBe(false);
    expect(sameMembers([1, 2], [1])).toBe(false);
    expect(sameMembers(["a", "b"], ["a", "c"])).toBe(false);
  });
});

describe("BADGES", () => {
  it("has the six collection slots", () => {
    expect(BADGES).toHaveLength(6);
    expect(new Set(BADGES).size).toBe(6);
  });
});
