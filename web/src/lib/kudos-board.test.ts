import { describe, expect, it } from "vitest";
import {
  boardHref,
  decodeCursor,
  encodeCursor,
  formatCampaignMoment,
  formatCount,
  isKudoId,
  kudoIdFromPath,
  parseBoardFilters,
  splitPage,
  stepIndex,
  toggledHeart,
  toggleFilter,
  mergeFeed,
} from "./kudos-board";

const ID = "20000000-0000-4000-8000-000000000001";

describe("parseBoardFilters", () => {
  it("reads both filters from the query", () => {
    expect(parseBoardFilters({ hashtag: "3", department: "12" })).toEqual({
      hashtagId: 3,
      departmentId: 12,
    });
  });

  it("has no filter when the query is empty", () => {
    expect(parseBoardFilters({})).toEqual({
      hashtagId: null,
      departmentId: null,
    });
  });

  it.each([
    "abc",
    "0",
    "-1",
    "1.5",
    "1e3",
    "99999999999",
    "32768",
    "100000",
    " 3",
    "",
  ])(
    "ignores a value that is not a small positive whole number (%j)",
    (value) => {
      expect(parseBoardFilters({ hashtag: value, department: value })).toEqual({
        hashtagId: null,
        departmentId: null,
      });
    },
  );

  it("accepts the largest id the database can hold", () => {
    expect(parseBoardFilters({ hashtag: "32767" }).hashtagId).toBe(32767);
  });

  it("uses the first value when a key is repeated", () => {
    expect(parseBoardFilters({ hashtag: ["4", "5"] })).toEqual({
      hashtagId: 4,
      departmentId: null,
    });
  });
});

describe("boardHref", () => {
  it("is the bare board without filters", () => {
    expect(boardHref({ hashtagId: null, departmentId: null })).toBe("/kudos");
  });

  it("carries the active filters", () => {
    expect(boardHref({ hashtagId: 3, departmentId: null })).toBe(
      "/kudos?hashtag=3",
    );
    expect(boardHref({ hashtagId: 3, departmentId: 12 })).toBe(
      "/kudos?hashtag=3&department=12",
    );
  });

  it("round-trips through parseBoardFilters", () => {
    const filters = { hashtagId: 7, departmentId: 2 };
    const query = Object.fromEntries(
      new URL(boardHref(filters), "http://x").searchParams,
    );
    expect(parseBoardFilters(query)).toEqual(filters);
  });
});

describe("toggleFilter", () => {
  const none = { hashtagId: null, departmentId: null };

  it("sets one filter and keeps the other", () => {
    expect(
      toggleFilter({ hashtagId: null, departmentId: 2 }, "hashtagId", 3),
    ).toEqual({ hashtagId: 3, departmentId: 2 });
  });

  it("replaces a different value", () => {
    expect(toggleFilter({ ...none, hashtagId: 3 }, "hashtagId", 4)).toEqual({
      ...none,
      hashtagId: 4,
    });
  });

  it("clears the filter when the same value is chosen again", () => {
    expect(
      toggleFilter({ hashtagId: 3, departmentId: 2 }, "hashtagId", 3),
    ).toEqual({ hashtagId: null, departmentId: 2 });
  });
});

describe("kudo ids", () => {
  it("recognises a uuid", () => {
    expect(isKudoId(ID)).toBe(true);
    expect(isKudoId("ABCDEF00-0000-4000-8000-000000000001")).toBe(false);
    expect(isKudoId("1")).toBe(false);
    expect(isKudoId(`${ID}/x`)).toBe(false);
  });

  it("finds the kudo id in a detail path only", () => {
    expect(kudoIdFromPath(`/kudos/${ID}`)).toBe(ID);
    expect(kudoIdFromPath("/kudos")).toBeNull();
    expect(kudoIdFromPath("/kudos/abc")).toBeNull();
    expect(kudoIdFromPath(`/profile/${ID}`)).toBeNull();
    expect(kudoIdFromPath(`/kudos/${ID}/edit`)).toBeNull();
  });
});

describe("carousel", () => {
  it("moves one step and stops at both ends", () => {
    expect(stepIndex(1, 1, 5)).toBe(2);
    expect(stepIndex(1, -1, 5)).toBe(0);
    expect(stepIndex(0, -1, 5)).toBe(0);
    expect(stepIndex(4, 1, 5)).toBe(4);
  });

  it("stays at zero when there is nothing to show", () => {
    expect(stepIndex(0, 1, 0)).toBe(0);
    expect(stepIndex(3, -1, 0)).toBe(0);
  });

  it("starts on the first card", () => {
    expect(stepIndex(0, 0, 5)).toBe(0);
    expect(stepIndex(0, 0, 0)).toBe(0);
  });
});

describe("feed cursor", () => {
  const cursor = { sentAt: "2025-12-20T03:04:05.123456+00:00", id: ID };

  it("round-trips", () => {
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
  });

  it("is safe to put in a query filter", () => {
    expect(encodeCursor(cursor)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it.each([
    null,
    5,
    "",
    "not-base64!",
    "e30",
    encodeBad({ sentAt: "yesterday", id: ID }),
    encodeBad({ sentAt: "9999-99-99T00:00:00Z", id: ID }),
    encodeBad({ sentAt: cursor.sentAt, id: "1" }),
    encodeBad({ sentAt: `${cursor.sentAt}),id.neq.x`, id: ID }),
  ])("rejects a cursor it did not make (%j)", (value) => {
    expect(decodeCursor(value)).toBeNull();
  });

  function encodeBad(value: unknown): string {
    return Buffer.from(JSON.stringify(value)).toString("base64url");
  }
});

describe("splitPage", () => {
  const rows = [1, 2, 3].map((n) => ({
    id: `${ID.slice(0, -1)}${n}`,
    created_at: `2025-12-0${n}T00:00:00+00:00`,
  }));

  it("keeps a full page and points at its last row when one more row exists", () => {
    const page = splitPage(rows, 2);
    expect(page.rows).toEqual(rows.slice(0, 2));
    expect(decodeCursor(page.nextCursor)).toEqual({
      sentAt: rows[1].created_at,
      id: rows[1].id,
    });
  });

  it("ends the list when no extra row came back", () => {
    expect(splitPage(rows, 3)).toEqual({ rows, nextCursor: null });
    expect(splitPage([], 3)).toEqual({ rows: [], nextCursor: null });
  });
});

describe("toggledHeart", () => {
  it("adds a heart", () => {
    expect(toggledHeart({ heartedByMe: false, heartPoints: 9 })).toEqual({
      heartedByMe: true,
      heartPoints: 10,
    });
  });

  it("takes it back without going below zero", () => {
    expect(toggledHeart({ heartedByMe: true, heartPoints: 10 })).toEqual({
      heartedByMe: false,
      heartPoints: 9,
    });
    expect(toggledHeart({ heartedByMe: true, heartPoints: 0 })).toEqual({
      heartedByMe: false,
      heartPoints: 0,
    });
  });
});

describe("formatCount", () => {
  it("groups thousands with a dot", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(1000)).toBe("1.000");
    expect(formatCount(1234567)).toBe("1.234.567");
  });
});

describe("formatCampaignMoment", () => {
  it("shows Vietnam time and day/month", () => {
    expect(formatCampaignMoment("2025-12-19T17:00:00+00:00")).toEqual({
      time: "00:00",
      date: "20/12",
    });
    expect(formatCampaignMoment("2025-12-21T16:59:00+00:00")).toEqual({
      time: "23:59",
      date: "21/12",
    });
  });
});

describe("mergeFeed", () => {
  const item = (id: string, text = "old") => ({ id, text });

  it("takes the fresh first page when nothing more was loaded", () => {
    const fresh = { kudos: [item("c", "new"), item("a", "new")], nextCursor: "x" };
    expect(mergeFeed({ kudos: [item("a"), item("b")], nextCursor: "y" }, fresh)).toEqual(fresh);
  });

  it("keeps loaded pages, refreshes known items and puts new ones first", () => {
    const current = { kudos: [item("a"), item("b"), item("c")], nextCursor: "after-c" };
    const fresh = { kudos: [item("n", "new"), item("a", "new")], nextCursor: "after-a" };
    expect(mergeFeed(current, fresh)).toEqual({
      kudos: [item("n", "new"), item("a", "new"), item("b"), item("c")],
      nextCursor: "after-c",
    });
  });

  it("keeps the end of the list when everything was loaded", () => {
    const current = { kudos: [item("a"), item("b"), item("c")], nextCursor: null };
    expect(mergeFeed(current, { kudos: [item("a")], nextCursor: "after-a" }).nextCursor).toBeNull();
  });

  it("handles an empty fresh page", () => {
    expect(mergeFeed({ kudos: [item("a")], nextCursor: null }, { kudos: [], nextCursor: null })).toEqual({ kudos: [], nextCursor: null });
  });
});
