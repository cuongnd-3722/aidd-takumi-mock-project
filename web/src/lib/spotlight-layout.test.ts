import { describe, expect, it } from "vitest";
import {
  BOARD,
  centerView,
  FONT_MAX,
  FONT_MIN,
  fontSizeFor,
  formatTickerTime,
  layoutSpotlight,
  matchesSearch,
  normalizeQuery,
  panView,
  RESERVED,
  RESET_VIEW,
  resetView,
  SCALE_MAX,
  zoomView,
  type SpotlightPerson,
} from "./spotlight-layout";

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const person = (n: number, kudos = 1): SpotlightPerson => ({
  id: uuid(n),
  name: `Nguyễn Văn Người ${n}`,
  kudos,
  latestKudoId: uuid(1000 + n),
  latestAt: "2025-12-20T13:30:00+00:00",
});
const crowdKudos = (index: number) => (index < 3 ? 9 : index < 10 ? 4 : 1);
const people = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    person(index + 1, crowdKudos(index)),
  );
const overlaps = (
  a: { x: number; y: number; width: number; height: number },
  b: typeof a,
) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

describe("fontSizeFor", () => {
  it("grows with kudos received and stays within the limits", () => {
    expect(fontSizeFor(1, 10)).toBe(FONT_MIN);
    expect(fontSizeFor(10, 10)).toBe(FONT_MAX);
    expect(fontSizeFor(5, 10)).toBeGreaterThan(FONT_MIN);
    expect(fontSizeFor(5, 10)).toBeLessThan(FONT_MAX);
    expect(fontSizeFor(50, 10)).toBe(FONT_MAX);
    expect(fontSizeFor(0, 10)).toBe(FONT_MIN);
  });

  it("uses the smallest size when everyone has the same count", () => {
    expect(fontSizeFor(1, 1)).toBe(FONT_MIN);
  });
});

describe("layoutSpotlight", () => {
  it("places everyone", () => {
    expect(layoutSpotlight(people(40))).toHaveLength(40);
  });

  it("gives the same positions every time, whatever the input order", () => {
    const first = layoutSpotlight(people(40));
    const second = layoutSpotlight([...people(40)].reverse());
    const byId = (nodes: typeof first) =>
      [...nodes].sort((a, b) => a.id.localeCompare(b.id));
    expect(byId(second)).toEqual(byId(first));
  });

  it("keeps every name inside the board and clear of the total, search and ticker", () => {
    for (const node of layoutSpotlight(people(60))) {
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.x + node.width).toBeLessThanOrEqual(BOARD.width);
      expect(node.y + node.height).toBeLessThanOrEqual(BOARD.height);
      expect(RESERVED.length).toBeGreaterThan(0);
      for (const zone of RESERVED) {
        expect(overlaps(node, zone)).toBe(false);
      }
    }
  });

  it("does not overlap names at a normal crowd size", () => {
    const nodes = layoutSpotlight(people(40));
    for (const [index, a] of nodes.entries()) {
      for (const b of nodes.slice(index + 1)) {
        expect(overlaps(a, b)).toBe(false);
      }
    }
  });

  it.each([80, 150, 300])(
    "does not overlap names in a crowd of %i, by drawing them smaller",
    (count) => {
      const nodes = layoutSpotlight(people(count));
      expect(nodes).toHaveLength(count);
      let pairs = 0;
      for (const [index, a] of nodes.entries()) {
        for (const b of nodes.slice(index + 1)) {
          pairs += overlaps(a, b) ? 1 : 0;
        }
      }
      expect(pairs).toBe(0);
      expect(Math.max(...nodes.map((node) => node.fontSize))).toBeLessThan(
        FONT_MAX,
      );
    },
  );

  it("still places a crowd too large to avoid overlap", () => {
    expect(layoutSpotlight(people(600))).toHaveLength(600);
  });

  it("sizes names by kudos received", () => {
    const nodes = layoutSpotlight([person(1, 1), person(2, 9)]);
    const size = (n: number) =>
      nodes.find((node) => node.id === uuid(n))!.fontSize;
    expect(size(2)).toBeGreaterThan(size(1));
  });

  it("returns nothing for nobody", () => {
    expect(layoutSpotlight([])).toEqual([]);
  });
});

describe("search", () => {
  it("trims and limits the query to 100 characters", () => {
    expect(normalizeQuery("  thảo  ")).toBe("thảo");
    expect(normalizeQuery("a".repeat(150))).toHaveLength(100);
  });

  it("matches without regard to case or Vietnamese marks", () => {
    expect(matchesSearch("Lê Thu Hà", "le thu ha")).toBe(true);
    expect(matchesSearch("Đinh Khánh Vy", "dinh")).toBe(true);
    expect(matchesSearch("Lê Thu Hà", "THU")).toBe(true);
    expect(matchesSearch("Lê Thu Hà", "hà")).toBe(true);
  });

  it("does not match other names or an empty query", () => {
    expect(matchesSearch("Lê Thu Hà", "khánh")).toBe(false);
    expect(matchesSearch("Lê Thu Hà", "   ")).toBe(false);
  });
});

describe("formatTickerTime", () => {
  it("shows Vietnam time as hh:mmAM/PM", () => {
    expect(formatTickerTime("2025-12-20T13:30:00+00:00")).toBe("08:30PM");
    expect(formatTickerTime("2025-12-20T17:05:00+00:00")).toBe("12:05AM");
    expect(formatTickerTime("2025-12-20T05:00:00+00:00")).toBe("12:00PM");
    expect(formatTickerTime("2025-12-20T02:09:00+00:00")).toBe("09:09AM");
  });
});

describe("view", () => {
  it("zooms in steps between the limits", () => {
    expect(zoomView(RESET_VIEW, 1).scale).toBe(1.5);
    expect(zoomView(RESET_VIEW, -1)).toEqual(RESET_VIEW);
    let view = RESET_VIEW;
    for (let index = 0; index < 20; index += 1) {
      view = zoomView(view, 1);
    }
    expect(view.scale).toBe(SCALE_MAX);
  });

  it("zooms about the centre and never shows outside the board", () => {
    const zoomed = zoomView(RESET_VIEW, 2);
    expect(zoomed).toEqual({
      scale: 2,
      x: -BOARD.width / 2,
      y: -BOARD.height / 2,
    });
    expect(zoomView(zoomed, -2)).toEqual(RESET_VIEW);
  });

  it("pans only while zoomed, and stops at the edges", () => {
    expect(panView(RESET_VIEW, 80, 80)).toEqual(RESET_VIEW);
    const zoomed = zoomView(RESET_VIEW, 2);
    expect(panView(zoomed, 80, 0).x).toBe(zoomed.x + 80);
    expect(panView(zoomed, 99999, 99999)).toEqual({ scale: 2, x: 0, y: 0 });
    expect(panView(zoomed, -99999, -99999)).toEqual({
      scale: 2,
      x: -BOARD.width,
      y: -BOARD.height,
    });
  });

  it("centres a name, within the edges", () => {
    const middle = {
      x: BOARD.width / 2 - 50,
      y: BOARD.height / 2 - 10,
      width: 100,
      height: 20,
    };
    expect(centerView(middle, 2)).toEqual({
      scale: 2,
      x: -BOARD.width / 2,
      y: -BOARD.height / 2,
    });
    expect(centerView({ x: 0, y: 0, width: 100, height: 20 }, 2)).toEqual({
      scale: 2,
      x: 0,
      y: 0,
    });
    expect(centerView(middle, 1)).toEqual(RESET_VIEW);
  });

  it("covers a narrow viewport and lets it pan sideways at scale 1", () => {
    const phone = { width: 327, height: 360 };
    const start = resetView(phone);
    expect(start.scale).toBe(1);
    expect(start.x).toBeLessThan(0);
    expect(start.y).toBe(0);
    expect(panView(start, 99999, 0, phone).x).toBe(0);
    expect(panView(start, -50, 0, phone).x).toBe(start.x - 50);
    expect(resetView()).toEqual(RESET_VIEW);
  });
});
