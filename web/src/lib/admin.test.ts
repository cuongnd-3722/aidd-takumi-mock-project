import { describe, expect, it, vi } from "vitest";
import {
  campaignErrorOf,
  collectPages,
  EXPORT_BATCH,
  EXPORT_MAX,
  isUuid,
  checkCampaign,
  dayRange,
  formatMoment,
  fromLocalInput,
  isDay,
  localInputValue,
  pageCount,
  pageWindow,
  parseKudoFilters,
  parsePage,
  parseUserFilters,
  toQuery,
} from "./admin";

describe("days", () => {
  it("accepts real calendar days only", () => {
    expect(isDay("2025-12-23")).toBe(true);
    expect(isDay("2025-02-30")).toBe(false);
    expect(isDay("23/12/2025")).toBe(false);
    expect(isDay("2025-12-23T00:00")).toBe(false);
    expect(isDay(20251223)).toBe(false);
    expect(isDay(undefined)).toBe(false);
  });

  it("turns a pair of days into Vietnam-time bounds, the end exclusive", () => {
    expect(dayRange("2025-12-23", "2025-12-24")).toEqual({
      from: "2025-12-22T17:00:00.000Z",
      to: "2025-12-24T17:00:00.000Z",
    });
    expect(dayRange("2025-12-31", "2025-12-31")).toEqual({
      from: "2025-12-30T17:00:00.000Z",
      to: "2025-12-31T17:00:00.000Z",
    });
  });

  it("leaves a missing or unreadable side open", () => {
    expect(dayRange("2025-12-23", "")).toEqual({
      from: "2025-12-22T17:00:00.000Z",
      to: null,
    });
    expect(dayRange(undefined, "2025-12-23")).toEqual({
      from: null,
      to: "2025-12-23T17:00:00.000Z",
    });
    expect(dayRange("soon", ["2025-12-23"])).toEqual({ from: null, to: null });
  });
});

describe("pages", () => {
  it("reads a page number, falling back to 1", () => {
    expect(parsePage("3")).toBe(3);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("-2")).toBe(1);
    expect(parsePage("2.5")).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage(["4"])).toBe(1);
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage("999999999999")).toBe(1);
  });

  it("counts pages, at least one", () => {
    expect(pageCount(0, 10)).toBe(1);
    expect(pageCount(10, 10)).toBe(1);
    expect(pageCount(11, 10)).toBe(2);
  });

  it("lists the pages to show, with gaps", () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(2, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(1, 20)).toEqual([1, 2, null, 20]);
    expect(pageWindow(10, 20)).toEqual([1, null, 9, 10, 11, null, 20]);
    expect(pageWindow(20, 20)).toEqual([1, null, 19, 20]);
    expect(pageWindow(3, 20)).toEqual([1, 2, 3, 4, null, 20]);
  });
});

describe("filters", () => {
  it("reads the review filters", () => {
    expect(
      parseKudoFilters({
        sender: " Lan ",
        receiver: "Minh",
        status: "spam",
        q: " thanks ",
        from: "2025-12-01",
        to: "2025-12-31",
        page: "2",
      }),
    ).toEqual({
      sender: "Lan",
      receiver: "Minh",
      status: "spam",
      search: "thanks",
      from: "2025-12-01",
      to: "2025-12-31",
      page: 2,
    });
  });

  it("drops what it does not understand", () => {
    expect(
      parseKudoFilters({
        status: "hidden",
        from: "yesterday",
        sender: ["a", "b"],
        q: "x".repeat(300),
      }),
    ).toEqual({
      sender: "",
      receiver: "",
      status: null,
      search: "x".repeat(100),
      from: "",
      to: "",
      page: 1,
    });
  });

  it("reads the user filters", () => {
    expect(
      parseUserFilters({
        unit: "4",
        level: "2",
        role: "admin",
        q: "an",
        page: "3",
      }),
    ).toEqual({ unit: 4, level: 2, role: "admin", search: "an", page: 3 });
    expect(parseUserFilters({ unit: "x", level: "7", role: "root" })).toEqual({
      unit: null,
      level: null,
      role: null,
      search: "",
      page: 1,
    });
    expect(parseUserFilters({ unit: "0", level: "0" })).toEqual({
      unit: null,
      level: 0,
      role: null,
      search: "",
      page: 1,
    });
  });

  it("builds a query string without empty values", () => {
    expect(
      toQuery({ q: "a b", status: "", page: 2, unit: null, role: undefined }),
    ).toBe("?q=a+b&page=2");
    expect(toQuery({ page: 1 })).toBe("");
    expect(toQuery({})).toBe("");
  });
});

describe("campaigns", () => {
  const ok = {
    name: "Double",
    startsAt: "2090-01-01T00:00:00.000Z",
    endsAt: "2090-01-02T00:00:00.000Z",
  };

  it("accepts a named window that ends after it starts", () => {
    expect(checkCampaign(ok)).toBeNull();
  });

  it("names what is wrong", () => {
    expect(checkCampaign({ ...ok, name: "   " })).toBe("name");
    expect(checkCampaign({ ...ok, name: "x".repeat(101) })).toBe("name");
    expect(checkCampaign({ ...ok, startsAt: "" })).toBe("missing");
    expect(checkCampaign({ ...ok, endsAt: "later" })).toBe("missing");
    expect(checkCampaign({ ...ok, endsAt: ok.startsAt })).toBe("range");
  });

  it("maps database refusals", () => {
    expect(campaignErrorOf("CAMPAIGN_OVERLAP")).toBe("overlap");
    expect(campaignErrorOf("CAMPAIGN_PAST")).toBe("past");
    expect(campaignErrorOf("CAMPAIGN_ENDED")).toBe("ended");
    expect(campaignErrorOf("CAMPAIGN_STARTED")).toBe("started");
    expect(campaignErrorOf("CAMPAIGN_RANGE")).toBe("range");
    expect(campaignErrorOf("CAMPAIGN_NAME")).toBe("name");
    expect(campaignErrorOf("connection reset")).toBe("unknown");
  });
});

describe("moments", () => {
  it("shows Vietnam time the way the design does", () => {
    expect(formatMoment("2025-12-23T03:00:00Z")).toBe("23/12/2025 - 10:00");
    expect(formatMoment("2025-12-31T18:05:00Z")).toBe("01/01/2026 - 01:05");
    expect(formatMoment(null)).toBe("");
    expect(formatMoment("never")).toBe("");
  });

  it("converts to and from a date-time field in Vietnam time", () => {
    expect(localInputValue("2025-12-22T17:00:00.000Z")).toBe(
      "2025-12-23T00:00",
    );
    expect(localInputValue("oops")).toBe("");
    expect(fromLocalInput("2025-12-23T00:00")).toBe("2025-12-22T17:00:00.000Z");
    expect(fromLocalInput("2025-12-23T23:59")).toBe("2025-12-23T16:59:00.000Z");
    expect(fromLocalInput("2025-13-40T00:00")).toBeNull();
    expect(fromLocalInput("")).toBeNull();
  });
});

describe("export paging", () => {
  it("recognises ids", () => {
    expect(isUuid("10000000-0000-4000-8000-00000000000a")).toBe(true);
    expect(isUuid("10000000-0000-4000-8000-00000000000")).toBe(false);
    expect(isUuid(7)).toBe(false);
  });

  it("reads every page until the total is reached", async () => {
    const all = Array.from({ length: EXPORT_BATCH + 3 }, (_, index) => index);
    const load = vi.fn(async (limit: number, offset: number) => ({
      items: all.slice(offset, offset + limit),
      total: all.length,
    }));
    expect(await collectPages(load)).toEqual(all);
    expect(load.mock.calls).toEqual([
      [EXPORT_BATCH, 0],
      [EXPORT_BATCH, EXPORT_BATCH],
    ]);
  });

  it("stops when a page comes back empty, and never passes the cap", async () => {
    expect(await collectPages(async () => ({ items: [], total: 50 }))).toEqual(
      [],
    );
    const endless = vi.fn(async (limit: number) => ({
      items: Array.from({ length: limit }, () => 1),
      total: Number.MAX_SAFE_INTEGER,
    }));
    expect(await collectPages(endless)).toHaveLength(EXPORT_MAX);
    expect(endless).toHaveBeenCalledTimes(EXPORT_MAX / EXPORT_BATCH);
  });
});
