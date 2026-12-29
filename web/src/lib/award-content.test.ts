import { describe, expect, it } from "vitest";
import {
  formatEventDate,
  formatPrize,
  formatQuantity,
  toAwardViews,
  toEventView,
  type AwardRow,
  type AwardTranslationRow,
} from "./award-content";

const translation = (locale: string, overrides: Partial<AwardTranslationRow> = {}): AwardTranslationRow => ({
  locale,
  name: `name-${locale}`,
  nav_label: `nav-${locale}`,
  card_description: `card-${locale}`,
  description: `description-${locale}`,
  unit: `unit-${locale}`,
  prize_primary_note: `primary-${locale}`,
  prize_secondary_note: null,
  ...overrides,
});

const row = (overrides: Partial<AwardRow> = {}): AwardRow => ({
  slug: "top-project",
  image_path: "/assets/awards/top-project.png",
  quantity: 2,
  prize_primary_vnd: 15_000_000,
  prize_secondary_vnd: null,
  award_translations: [translation("vi"), translation("en")],
  ...overrides,
});

describe("formatPrize", () => {
  it("writes Vietnamese amounts with dots and VNĐ", () => {
    expect(formatPrize(7_000_000, "vi")).toBe("7.000.000 VNĐ");
    expect(formatPrize(15_000_000, "vi")).toBe("15.000.000 VNĐ");
  });

  it("writes English amounts with commas and VND", () => {
    expect(formatPrize(7_000_000, "en")).toBe("7,000,000 VND");
    expect(formatPrize(500, "en")).toBe("500 VND");
  });
});

describe("formatQuantity", () => {
  it("pads a single digit to two", () => {
    expect(formatQuantity(1)).toBe("01");
    expect(formatQuantity(3)).toBe("03");
  });

  it("leaves two or more digits alone", () => {
    expect(formatQuantity(10)).toBe("10");
    expect(formatQuantity(120)).toBe("120");
  });
});

describe("formatEventDate", () => {
  it("shows the day in Vietnam time", () => {
    expect(formatEventDate("2025-12-26T18:30:00+07:00")).toBe("26/12/2025");
  });

  it("does not slip to the previous day for an early-morning Vietnam time stored in UTC", () => {
    expect(formatEventDate("2025-12-26T17:30:00Z")).toBe("27/12/2025");
  });
});

describe("toAwardViews", () => {
  it("turns a row into the view for the requested language", () => {
    expect(toAwardViews([row()], "en")).toEqual([
      {
        slug: "top-project",
        image: "/assets/awards/top-project.png",
        name: "name-en",
        navLabel: "nav-en",
        cardDescription: "card-en",
        description: "description-en",
        quantity: "02",
        unit: "unit-en",
        prizes: [{ amount: "15,000,000 VND", note: "primary-en" }],
      },
    ]);
  });

  it("lists a second prize only when the award has one", () => {
    const [view] = toAwardViews(
      [
        row({
          slug: "signature-2025-creator",
          prize_primary_vnd: 5_000_000,
          prize_secondary_vnd: 8_000_000,
          award_translations: [translation("vi", { prize_secondary_note: "cho giải tập thể" })],
        }),
      ],
      "vi",
    );
    expect(view.prizes).toEqual([
      { amount: "5.000.000 VNĐ", note: "primary-vi" },
      { amount: "8.000.000 VNĐ", note: "cho giải tập thể" },
    ]);
  });

  it("falls back to Vietnamese when the requested language is missing", () => {
    const [view] = toAwardViews([row({ award_translations: [translation("vi")] })], "en");
    expect(view.name).toBe("name-vi");
    expect(view.prizes[0].amount).toBe("15,000,000 VND");
  });

  it("keeps the order it was given", () => {
    const views = toAwardViews([row({ slug: "mvp" }), row({ slug: "top-talent" })], "vi");
    expect(views.map((view) => view.slug)).toEqual(["mvp", "top-talent"]);
  });

  it("leaves out an award with no usable text or an address the pages do not know", () => {
    expect(toAwardViews([row({ award_translations: [] }), row({ slug: "surprise-award" })], "vi")).toEqual([]);
  });
});

describe("toEventView", () => {
  const settings = { starts_at: "2025-12-26T11:30:00+00:00", venue_vi: "Âu Cơ Art Center", venue_en: "Au Co Art Center" };

  it("picks the venue for the language and derives the date", () => {
    expect(toEventView(settings, "vi")).toEqual({
      startsAt: "2025-12-26T11:30:00+00:00",
      date: "26/12/2025",
      venue: "Âu Cơ Art Center",
    });
    expect(toEventView(settings, "en").venue).toBe("Au Co Art Center");
  });
});
