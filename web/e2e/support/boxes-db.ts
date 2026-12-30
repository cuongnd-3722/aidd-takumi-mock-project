import { createClient } from "@supabase/supabase-js";
import { localSupabase, readLocalStatus } from "./supabase-local";

const ALL = [
  "stay-gold",
  "flow-to-horizon",
  "touch-of-light",
  "beyond-the-boundary",
  "revival",
  "root-further",
];

export function boxesDb() {
  const { url } = localSupabase();
  const db = createClient(url, readLocalStatus().secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const must = <T>({
    data,
    error,
  }: {
    data: T;
    error: { message: string } | null;
  }): T => {
    if (error) {
      throw new Error(error.message);
    }
    return data;
  };

  const give = async (ownerId: string, count: number) => {
    must(
      await db
        .from("secret_boxes")
        .insert(Array.from({ length: count }, () => ({ owner_id: ownerId }))),
    );
  };

  const owned = async (ownerId: string): Promise<string[]> => {
    const rows = must(
      await db
        .from("user_badges")
        .select("badges(slug)")
        .eq("user_id", ownerId),
    ) as unknown as { badges: { slug: string } }[];
    return rows.map((row) => row.badges.slug);
  };

  const giveOpened = async (ownerId: string, slugs: string[]) => {
    const badges = must(
      await db.from("badges").select("id, slug").in("slug", slugs),
    ) as { id: number; slug: string }[];
    for (const badge of badges) {
      const [box] = must(
        await db
          .from("secret_boxes")
          .insert({
            owner_id: ownerId,
            opened_at: new Date().toISOString(),
            badge_id: badge.id,
          })
          .select("id"),
      ) as { id: string }[];
      must(
        await db
          .from("user_badges")
          .insert({ user_id: ownerId, badge_id: badge.id, box_id: box.id }),
      );
    }
  };

  const reset = async (ownerId: string) => {
    must(await db.from("gift_awards").delete().eq("user_id", ownerId));
    must(await db.from("secret_boxes").delete().eq("owner_id", ownerId));
  };

  const giveBox = async (ownerId: string, slug: string) => {
    const [badge] = must(
      await db.from("badges").select("id").eq("slug", slug),
    ) as { id: number }[];
    must(
      await db
        .from("secret_boxes")
        .insert({ owner_id: ownerId, badge_id: badge.id }),
    );
  };

  const nextBadge = async (ownerId: string): Promise<string> => {
    const [box] = must(
      await db
        .from("secret_boxes")
        .select("badges(slug)")
        .eq("owner_id", ownerId)
        .is("opened_at", null)
        .order("granted_at")
        .order("id")
        .limit(1),
    ) as unknown as { badges: { slug: string } }[];
    return box.badges.slug;
  };

  const setOpensAt = async (opensAt: string | null) => {
    must(await db.from("event_settings").update({ opens_at: opensAt }).eq("id", true));
  };

  const clearCampaigns = async (prefix: string) => {
    must(await db.from("campaigns").delete().like("name", `${prefix}%`));
  };

  const setRole = async (userId: string, role: "user" | "admin") => {
    must(await db.from("profiles").update({ role }).eq("id", userId));
  };

  const gifts = async (ownerId: string): Promise<number> =>
    (
      must(
        await db.from("gift_awards").select("id").eq("user_id", ownerId),
      ) as unknown[]
    ).length;

  return { setOpensAt, clearCampaigns, setRole, give, giveBox, giveOpened, reset, nextBadge, owned, gifts, ALL };
}
