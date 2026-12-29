import { describe, expect, it } from "vitest";
import {
  noticeMessage,
  badgeText,
  isUnread,
  NOTHING_SEEN,
  parseCursor,
  parseNotice,
  relativeTime,
  seeAll,
  seeOne,
  toNoticePage,
  type Notice,
} from "./notifications";

const row = (over: Record<string, unknown> = {}) => ({
  id: 7,
  type: "secret_box",
  payload: {},
  read_at: null,
  created_at: "2026-12-29T03:00:00+00:00",
  ...over,
});

describe("parseNotice", () => {
  it("reads each kind of notice", () => {
    expect(parseNotice(row())).toEqual({
      id: 7,
      type: "secret_box",
      unread: true,
      createdAt: "2026-12-29T03:00:00+00:00",
    });
    expect(
      parseNotice(
        row({ type: "kudo_hidden", read_at: "2026-12-29T04:00:00+00:00" }),
      ),
    ).toMatchObject({ type: "kudo_hidden", unread: false });
    expect(
      parseNotice(
        row({
          type: "kudo_received",
          payload: { sender_name: "Lan", kudo_id: "x" },
        }),
      ),
    ).toMatchObject({ type: "kudo_received", senderName: "Lan" });
    expect(
      parseNotice(row({ type: "heart", payload: { recipient_name: "Minh" } })),
    ).toMatchObject({ type: "heart", recipientName: "Minh" });
    expect(
      parseNotice(
        row({ type: "rank_up", payload: { title: "rising", kudos: 5 } }),
      ),
    ).toMatchObject({ type: "rank_up", title: "rising", kudos: 5 });
    expect(
      parseNotice(row({ type: "all_icons", payload: { gift: "Quà" } })),
    ).toMatchObject({ type: "all_icons", gift: "Quà" });
  });

  it.each([
    null,
    "notice",
    row({ id: "7" }),
    row({ id: 1.5 }),
    row({ type: "admin_review" }),
    row({ created_at: 5 }),
    row({ payload: null, type: "heart" }),
    row({ type: "kudo_received", payload: {} }),
    row({ type: "kudo_received", payload: { sender_name: "" } }),
    row({ type: "heart", payload: { recipient_name: 3 } }),
    row({ type: "rank_up", payload: { title: "mythic", kudos: 5 } }),
    row({ type: "rank_up", payload: { title: "new", kudos: "5" } }),
    row({ type: "rank_up", payload: { title: "new", kudos: -1 } }),
    row({ type: "all_icons", payload: {} }),
  ])("refuses %j", (bad) => {
    expect(parseNotice(bad)).toBeNull();
  });
});

describe("toNoticePage", () => {
  const rows = (count: number) =>
    Array.from({ length: count }, (_, index) => row({ id: 100 - index }));

  it("keeps a page and points at the next one when there is more", () => {
    const page = toNoticePage(rows(11), 10);
    expect(page.items).toHaveLength(10);
    expect(page.cursor).toBe(91);
  });

  it("has no cursor on the last page", () => {
    expect(toNoticePage(rows(10), 10).cursor).toBeNull();
    expect(toNoticePage([], 10)).toEqual({ items: [], cursor: null });
  });

  it("drops rows it cannot read without losing its place", () => {
    const page = toNoticePage(
      [
        row({ id: 9 }),
        row({ id: 8, type: "mystery" }),
        row({ id: 7 }),
        row({ id: 6 }),
      ],
      3,
    );
    expect(page.items.map((item) => item.id)).toEqual([9, 7]);
    expect(page.cursor).toBe(7);
  });
});

describe("relativeTime", () => {
  const now = Date.parse("2026-12-29T12:00:00Z");
  const ago = (ms: number) => new Date(now - ms).toISOString();
  const MIN = 60_000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  it.each([
    [30_000, "now", 0],
    [MIN, "minute", 1],
    [15 * MIN, "minute", 15],
    [59 * MIN + 59_000, "minute", 59],
    [HOUR, "hour", 1],
    [23 * HOUR, "hour", 23],
    [DAY, "day", 1],
    [6 * DAY, "day", 6],
    [7 * DAY, "week", 1],
    [29 * DAY, "week", 4],
    [30 * DAY, "month", 1],
    [364 * DAY, "month", 12],
    [365 * DAY, "year", 1],
    [800 * DAY, "year", 2],
  ])("%d ms ago is %s %d", (ms, unit, count) => {
    expect(relativeTime(ago(ms), now)).toEqual({ unit, count });
  });

  it("treats the future and unreadable dates as just now", () => {
    expect(relativeTime(ago(-5 * MIN), now)).toEqual({ unit: "now", count: 0 });
    expect(relativeTime("yesterday-ish", now)).toEqual({
      unit: "now",
      count: 0,
    });
  });
});

describe("badgeText", () => {
  it("is empty at zero, exact up to 99 and capped after", () => {
    expect(badgeText(0)).toBe("");
    expect(badgeText(-2)).toBe("");
    expect(badgeText(Number.NaN)).toBe("");
    expect(badgeText(1)).toBe("1");
    expect(badgeText(99)).toBe("99");
    expect(badgeText(100)).toBe("99+");
  });
});

describe("what has been seen", () => {
  const notice = (id: number, unread = true): Notice => ({
    id,
    type: "secret_box",
    unread,
    createdAt: "a",
  });

  it("starts with everything the server calls unread", () => {
    expect(isUnread(notice(3), NOTHING_SEEN)).toBe(true);
    expect(isUnread(notice(3, false), NOTHING_SEEN)).toBe(false);
  });

  it("marks one and leaves the rest", () => {
    const seen = seeOne(NOTHING_SEEN, 3);
    expect(isUnread(notice(3), seen)).toBe(false);
    expect(isUnread(notice(4), seen)).toBe(true);
    expect(seeOne(seen, 3)).toBe(seen);
  });

  it("marks everything up to a point, but not what arrives later", () => {
    const seen = seeAll(seeOne(seeOne(NOTHING_SEEN, 3), 9), 5);
    expect(seen).toEqual({ ids: [9], upTo: 5 });
    expect(isUnread(notice(5), seen)).toBe(false);
    expect(isUnread(notice(6), seen)).toBe(true);
    expect(isUnread(notice(9), seen)).toBe(false);
    expect(seeAll(seen, 4)).toBe(seen);
    expect(seeOne(seen, 2)).toBe(seen);
  });
});

describe("parseCursor", () => {
  it("accepts a positive whole number only", () => {
    expect(parseCursor(12)).toBe(12);
    expect(parseCursor(null)).toBeNull();
    expect(parseCursor(0)).toBeNull();
    expect(parseCursor(-4)).toBeNull();
    expect(parseCursor(2.5)).toBeNull();
    expect(parseCursor("12")).toBeNull();
    expect(parseCursor(Number.MAX_SAFE_INTEGER + 2)).toBeNull();
  });
});

describe("noticeMessage", () => {
  const base = { id: 1, unread: true, createdAt: "a" };

  it("picks the template and its values for each kind", () => {
    expect(
      noticeMessage({ ...base, type: "kudo_received", senderName: "Lan" }),
    ).toEqual({ key: "kudoReceived", values: { name: "Lan" } });
    expect(
      noticeMessage({ ...base, type: "heart", recipientName: "Minh" }),
    ).toEqual({ key: "heart", values: { name: "Minh" } });
    expect(noticeMessage({ ...base, type: "all_icons", gift: "Quà" })).toEqual({
      key: "allIcons",
      values: { gift: "Quà" },
    });
    expect(noticeMessage({ ...base, type: "secret_box" })).toEqual({
      key: "secretBox",
      values: {},
    });
    expect(noticeMessage({ ...base, type: "kudo_hidden" })).toEqual({
      key: "kudoHidden",
      values: {},
    });
  });

  it("leaves the title of a rank up to be translated", () => {
    expect(
      noticeMessage({ ...base, type: "rank_up", title: "super", kudos: 12 }),
    ).toEqual({ key: "rankUp", values: { count: 12 }, title: "super" });
  });
});
