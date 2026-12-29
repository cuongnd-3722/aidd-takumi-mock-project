import type { Badge } from "@/lib/profile";
import { ownedBadges } from "@/lib/secret-box";
import { requireSession } from "./session";

export type GiftRecipient = {
  id: string;
  name: string;
  avatarUrl: string | null;
};

const GIFT_LIST_SIZE = 10;

export async function getBadges(userId: string): Promise<Badge[]> {
  const supabase = await requireSession();
  const { data, error } = await supabase
    .from("profile_badges")
    .select("slug")
    .eq("user_id", userId);
  if (error) {
    throw new Error(`Could not load the icon collection: ${error.message}`);
  }
  return ownedBadges(data as { slug: string }[]);
}

export async function getLatestGifts(): Promise<GiftRecipient[]> {
  const supabase = await requireSession();
  const { data, error } = await supabase
    .from("latest_gifts")
    .select("user_id, full_name, avatar_url")
    .order("awarded_at", { ascending: false })
    .order("user_id")
    .limit(GIFT_LIST_SIZE);
  if (error) {
    throw new Error(`Could not load the latest gifts: ${error.message}`);
  }
  return (
    data as {
      user_id: string;
      full_name: string;
      avatar_url: string | null;
    }[]
  ).map((row) => ({
    id: row.user_id,
    name: row.full_name,
    avatarUrl: row.avatar_url,
  }));
}
