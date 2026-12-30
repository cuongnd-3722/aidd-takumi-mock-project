import { getLocale } from "next-intl/server";
import {
  toAwardViews,
  toEventView,
  type AwardRow,
  type AwardView,
  type EventSettingsRow,
  type EventView,
} from "@/lib/award-content";
import { resolveLocale } from "@/lib/locale";
import { requireSession } from "./session";

const AWARD_COLUMNS =
  "slug, image_path, quantity, prize_primary_vnd, prize_secondary_vnd, award_translations(locale, name, nav_label, card_description, description, unit, prize_primary_note, prize_secondary_note)";

export async function getAwards(): Promise<AwardView[]> {
  const supabase = await requireSession();
  const { data, error } = await supabase.from("awards").select(AWARD_COLUMNS).order("sort_order");
  if (error) {
    throw new Error(`Could not load awards: ${error.message}`);
  }
  return toAwardViews(data as AwardRow[], resolveLocale(await getLocale()));
}

export async function getEvent(): Promise<EventView> {
  const supabase = await requireSession();
  const { data, error } = await supabase.from("event_settings").select("starts_at, venue_vi, venue_en").single();
  if (error) {
    throw new Error(`Could not load event settings: ${error.message}`);
  }
  return toEventView(data as EventSettingsRow, resolveLocale(await getLocale()));
}

export async function getOpensAt(): Promise<string | null> {
  const supabase = await requireSession();
  const { data, error } = await supabase.from("event_settings").select("opens_at").single();
  if (error) {
    throw new Error(`Could not load the opening time: ${error.message}`);
  }
  return data.opens_at ? new Date(data.opens_at as string).toISOString() : null;
}

export type Hashtag = { id: number; name: string };

export async function getHashtags(): Promise<Hashtag[]> {
  const supabase = await requireSession();
  const { data, error } = await supabase.from("hashtags").select("id, name").order("sort_order");
  if (error) {
    throw new Error(`Could not load hashtags: ${error.message}`);
  }
  return data as Hashtag[];
}
