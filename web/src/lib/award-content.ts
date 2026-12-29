import { isAwardSlug, type AwardSlug } from "./award-slug";
import { DEFAULT_LOCALE, type Locale } from "./locale";

export type AwardRow = {
  slug: string;
  image_path: string;
  quantity: number;
  prize_primary_vnd: number;
  prize_secondary_vnd: number | null;
  award_translations: AwardTranslationRow[];
};

export type AwardTranslationRow = {
  locale: string;
  name: string;
  nav_label: string;
  card_description: string;
  description: string;
  unit: string;
  prize_primary_note: string | null;
  prize_secondary_note: string | null;
};

export type AwardView = {
  slug: AwardSlug;
  image: string;
  name: string;
  navLabel: string;
  cardDescription: string;
  description: string;
  quantity: string;
  unit: string;
  prizes: { amount: string; note: string | null }[];
};

export type EventSettingsRow = { starts_at: string; venue_vi: string; venue_en: string };
export type EventView = { startsAt: string; date: string; venue: string };

const EVENT_TIME_ZONE = "Asia/Ho_Chi_Minh";

export function formatPrize(amountVnd: number, locale: Locale): string {
  return locale === "vi"
    ? `${amountVnd.toLocaleString("vi-VN")} VNĐ`
    : `${amountVnd.toLocaleString("en-US")} VND`;
}

export function formatQuantity(quantity: number): string {
  return String(quantity).padStart(2, "0");
}

export function formatEventDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: EVENT_TIME_ZONE }).format(new Date(iso));
}

export function toAwardViews(rows: AwardRow[], locale: Locale): AwardView[] {
  return rows.flatMap((row) => {
    const text =
      row.award_translations.find((item) => item.locale === locale) ??
      row.award_translations.find((item) => item.locale === DEFAULT_LOCALE);
    if (!text || !isAwardSlug(row.slug)) {
      return [];
    }
    const prizes = [{ amount: formatPrize(row.prize_primary_vnd, locale), note: text.prize_primary_note }];
    if (row.prize_secondary_vnd !== null) {
      prizes.push({ amount: formatPrize(row.prize_secondary_vnd, locale), note: text.prize_secondary_note });
    }
    return [
      {
        slug: row.slug,
        image: row.image_path,
        name: text.name,
        navLabel: text.nav_label,
        cardDescription: text.card_description,
        description: text.description,
        quantity: formatQuantity(row.quantity),
        unit: text.unit,
        prizes,
      },
    ];
  });
}

export function toEventView(row: EventSettingsRow, locale: Locale): EventView {
  return {
    startsAt: row.starts_at,
    date: formatEventDate(row.starts_at),
    venue: locale === "vi" ? row.venue_vi : row.venue_en,
  };
}
