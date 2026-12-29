import { describe, expect, it } from "vitest";
import {
  boxReducer,
  canOpen,
  formatBoxCount,
  initialBox,
  ownedBadges,
  parseBoxResult,
  type BoxResult,
  type BoxState,
} from "./secret-box";

const result = (over: Partial<BoxResult> = {}): BoxResult => ({
  badge: "revival",
  gift: false,
  unopened: 1,
  ...over,
});

describe("ownedBadges", () => {
  it("keeps known icons in collection order, once each", () => {
    expect(
      ownedBadges([
        { slug: "root-further" },
        { slug: "revival" },
        { slug: "revival" },
      ]),
    ).toEqual(["revival", "root-further"]);
  });

  it("ignores unknown names", () => {
    expect(ownedBadges([{ slug: "golden-ticket" }])).toEqual([]);
    expect(ownedBadges([])).toEqual([]);
  });
});

describe("parseBoxResult", () => {
  it("reads what the server returns", () => {
    expect(
      parseBoxResult({ badge: "stay-gold", gift: true, unopened: 3 }),
    ).toEqual({ badge: "stay-gold", gift: true, unopened: 3 });
  });

  it.each([
    null,
    undefined,
    "revival",
    {},
    { badge: "golden-ticket", gift: false, unopened: 1 },
    { badge: "revival", gift: "yes", unopened: 1 },
    { badge: "revival", gift: false, unopened: -1 },
    { badge: "revival", gift: false, unopened: 1.5 },
    { badge: "revival", gift: false, unopened: "1" },
  ])("refuses %j", (row) => {
    expect(parseBoxResult(row)).toBeNull();
  });
});

describe("formatBoxCount", () => {
  it("pads to two digits like the design", () => {
    expect(formatBoxCount(5)).toBe("05");
    expect(formatBoxCount(0)).toBe("00");
    expect(formatBoxCount(12)).toBe("12");
    expect(formatBoxCount(120)).toBe("120");
  });

  it("never shows a negative or broken number", () => {
    expect(formatBoxCount(-3)).toBe("00");
    expect(formatBoxCount(Number.NaN)).toBe("00");
    expect(formatBoxCount(2.9)).toBe("02");
  });
});

describe("boxReducer", () => {
  const idle = initialBox(2);

  it("starts idle with the number of boxes", () => {
    expect(idle).toEqual({
      phase: "idle",
      unopened: 2,
      result: null,
      failed: false,
      giftReady: false,
    });
    expect(initialBox(-1).unopened).toBe(0);
  });

  it("can open only with a box left and nothing in flight", () => {
    expect(canOpen(idle)).toBe(true);
    expect(canOpen(initialBox(0))).toBe(false);
    expect(canOpen({ ...idle, phase: "opening" })).toBe(false);
    expect(canOpen({ ...idle, phase: "result" })).toBe(true);
    expect(canOpen({ ...idle, phase: "gift" })).toBe(false);
    expect(canOpen({ ...idle, phase: "prize" })).toBe(false);
  });

  it("opens, then shows the result with the server's count", () => {
    const opening = boxReducer(idle, { type: "open" });
    expect(opening.phase).toBe("opening");
    const done = boxReducer(opening, { type: "opened", result: result() });
    expect(done).toEqual({
      phase: "result",
      unopened: 1,
      result: result(),
      failed: false,
      giftReady: false,
    });
  });

  it("ignores a second open while one is in flight, and an open with no box", () => {
    const opening = boxReducer(idle, { type: "open" });
    expect(boxReducer(opening, { type: "open" })).toBe(opening);
    const empty = initialBox(0);
    expect(boxReducer(empty, { type: "open" })).toBe(empty);
  });

  it("ignores a result or a failure that nobody is waiting for", () => {
    expect(boxReducer(idle, { type: "opened", result: result() })).toBe(idle);
    expect(boxReducer(idle, { type: "failed", empty: true })).toBe(idle);
  });

  it("goes back after a failure, keeping the last icon on screen", () => {
    const failed = boxReducer(boxReducer(idle, { type: "open" }), {
      type: "failed",
      empty: false,
    });
    expect(failed).toMatchObject({ phase: "idle", unopened: 2, failed: true });
    const shown: BoxState = { ...idle, phase: "result", result: result() };
    const again = boxReducer(boxReducer(shown, { type: "open" }), {
      type: "failed",
      empty: false,
    });
    expect(again).toMatchObject({
      phase: "result",
      result: result(),
      failed: true,
    });
    expect(boxReducer(again, { type: "open" }).failed).toBe(false);
  });

  it("drops the count to zero when the server says there is no box", () => {
    const failed = boxReducer(boxReducer(idle, { type: "open" }), {
      type: "failed",
      empty: true,
    });
    expect(failed.unopened).toBe(0);
    expect(canOpen(failed)).toBe(false);
  });

  it("offers the gift once earned and walks through it", () => {
    const won = boxReducer(boxReducer(idle, { type: "open" }), {
      type: "opened",
      result: result({ gift: true }),
    });
    expect(won.giftReady).toBe(true);
    const later = boxReducer(boxReducer(won, { type: "open" }), {
      type: "opened",
      result: result({ unopened: 0 }),
    });
    expect(later.giftReady).toBe(true);
    const gift = boxReducer(later, { type: "gift" });
    expect(gift.phase).toBe("gift");
    expect(boxReducer(gift, { type: "prize" }).phase).toBe("prize");
  });

  it("has no gift step without a gift", () => {
    const shown: BoxState = { ...idle, phase: "result", result: result() };
    expect(boxReducer(shown, { type: "gift" })).toBe(shown);
    expect(boxReducer(shown, { type: "prize" })).toBe(shown);
    expect(
      boxReducer({ ...idle, giftReady: true }, { type: "gift" }).phase,
    ).toBe("idle");
  });

  it("starts over when reopened, with the page's count", () => {
    const shown: BoxState = {
      ...idle,
      phase: "result",
      result: result(),
      failed: true,
    };
    expect(boxReducer(shown, { type: "reopen", unopened: 4 })).toEqual(
      initialBox(4),
    );
    const seen = boxReducer(
      boxReducer({ ...shown, giftReady: true }, { type: "gift" }),
      { type: "prize" },
    );
    expect(seen.giftReady).toBe(false);
    expect(boxReducer(seen, { type: "reopen", unopened: 0 })).toEqual(
      initialBox(0),
    );
  });

  it("keeps an open in flight and an unclaimed gift across a reopen", () => {
    const opening = boxReducer(idle, { type: "open" });
    expect(boxReducer(opening, { type: "reopen", unopened: 9 })).toBe(opening);
    const won: BoxState = {
      ...idle,
      phase: "result",
      result: result({ gift: true }),
      giftReady: true,
    };
    expect(boxReducer(won, { type: "reopen", unopened: 9 })).toBe(won);
    const peeking = boxReducer(won, { type: "gift" });
    expect(boxReducer(peeking, { type: "reopen", unopened: 9 })).toBe(peeking);
  });
});
