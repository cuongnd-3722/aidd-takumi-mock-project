import {
  decodeCursor,
  FEED_PAGE_SIZE,
  HIGHLIGHT_SIZE,
  isKudoId,
  splitPage,
  type BoardFilters,
  type Campaign,
} from "@/lib/kudos-board";
import {
  toKudoView,
  toProfileStatsView,
  type FeedRow,
  type KudoView,
  type ProfileStatsView,
  type StatsRow,
} from "@/lib/kudos";
import {
  SPOTLIGHT_PEOPLE_MAX,
  TICKER_SIZE,
  type SpotlightData,
} from "@/lib/spotlight-layout";
import { requireSession } from "./session";

const BUCKET = "kudo-images";
const IMAGE_URL_SECONDS = 60 * 60;

type Supabase = Awaited<ReturnType<typeof requireSession>>;
export type BoardKudo = KudoView & { imageUrls: string[] };
export type FeedPage = { kudos: BoardKudo[]; nextCursor: string | null };
export type Department = { id: number; code: string };
export type ProfileScope = { tab: "received"; id: string } | { tab: "sent" };
export type ProfilePreview = {
  id: string;
  name: string;
  avatarUrl: string | null;
  departmentCode: string | null;
  stats: ProfileStatsView;
};

function publicKudos(supabase: Supabase, filters: BoardFilters) {
  let query = supabase.from("kudos_feed").select("*").eq("status", "public");
  if (filters.hashtagId !== null) {
    query = query.contains("hashtag_ids", [filters.hashtagId]);
  }
  if (filters.departmentId !== null) {
    query = query.eq("recipient_department_id", filters.departmentId);
  }
  return query;
}

async function withImages(
  supabase: Supabase,
  rows: FeedRow[],
): Promise<BoardKudo[]> {
  const views = rows.map(toKudoView);
  const paths = views.flatMap((view) => view.imagePaths);
  const urls = new Map<string, string>();
  if (paths.length > 0) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(paths, IMAGE_URL_SECONDS);
    if (error) {
      console.error("Could not sign kudo images:", error.message);
    }
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) {
        urls.set(item.path, item.signedUrl);
      }
    }
  }
  return views.map((view) => ({
    ...view,
    imageUrls: view.imagePaths.flatMap((path) => urls.get(path) ?? []),
  }));
}

export async function getHighlights(
  filters: BoardFilters,
): Promise<BoardKudo[]> {
  const supabase = await requireSession();
  const { data, error } = await publicKudos(supabase, filters)
    .order("heart_points", { ascending: false })
    .order("created_at")
    .order("id")
    .limit(HIGHLIGHT_SIZE);
  if (error) {
    throw new Error(`Could not load highlight kudos: ${error.message}`);
  }
  return withImages(supabase, data as FeedRow[]);
}

export async function getFeedPage(
  filters: BoardFilters,
  cursorValue: string | null,
): Promise<FeedPage> {
  const supabase = await requireSession();
  return pageOf(supabase, publicKudos(supabase, filters), cursorValue);
}

export async function getProfileKudos(scope: ProfileScope, cursorValue: string | null): Promise<FeedPage> {
  const supabase = await requireSession();
  const all = supabase.from("kudos_feed").select("*");
  const query = scope.tab === "sent" ? all.is("is_mine", true) : all.eq("recipient_id", scope.id).eq("status", "public");
  return pageOf(supabase, query, cursorValue);
}

export async function countProfileKudos(scope: ProfileScope): Promise<number> {
  const supabase = await requireSession();
  const all = supabase.from("kudos_feed").select("id", { count: "exact", head: true });
  const { count, error } = await (scope.tab === "sent"
    ? all.is("is_mine", true)
    : all.eq("recipient_id", scope.id).eq("status", "public"));
  if (error) {
    throw new Error(`Could not count kudos: ${error.message}`);
  }
  return count ?? 0;
}

async function pageOf(supabase: Supabase, base: ReturnType<typeof publicKudos>, cursorValue: string | null): Promise<FeedPage> {
  let query = base;
  const cursor = decodeCursor(cursorValue);
  if (cursor) {
    query = query.or(
      `created_at.lt."${cursor.sentAt}",and(created_at.eq."${cursor.sentAt}",id.lt.${cursor.id})`,
    );
  }
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(FEED_PAGE_SIZE + 1);
  if (error) {
    throw new Error(`Could not load kudos: ${error.message}`);
  }
  const page = splitPage(data as FeedRow[], FEED_PAGE_SIZE);
  return {
    kudos: await withImages(supabase, page.rows),
    nextCursor: page.nextCursor,
  };
}

export async function getKudo(id: string): Promise<BoardKudo | null> {
  if (!isKudoId(id)) {
    return null;
  }
  const supabase = await requireSession();
  const { data, error } = await supabase
    .from("kudos_feed")
    .select("*")
    .eq("id", id)
    .eq("status", "public")
    .maybeSingle();
  if (error) {
    throw new Error(`Could not load the kudo: ${error.message}`);
  }
  return data ? (await withImages(supabase, [data as FeedRow]))[0] : null;
}

async function statsOf(
  supabase: Supabase,
  id: string,
): Promise<ProfileStatsView | null> {
  const { data, error } = await supabase
    .from("profile_stats")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    throw new Error(`Could not load profile stats: ${error.message}`);
  }
  return data ? toProfileStatsView(data as StatsRow) : null;
}

export async function getStats(id: string): Promise<ProfileStatsView> {
  const stats = await statsOf(await requireSession(), id);
  if (!stats) {
    throw new Error("The signed-in profile has no stats row");
  }
  return stats;
}

export async function getProfilePreview(
  id: string,
): Promise<ProfilePreview | null> {
  if (!isKudoId(id)) {
    return null;
  }
  const supabase = await requireSession();
  const [{ data, error }, stats] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url, departments(code)")
      .eq("id", id)
      .maybeSingle(),
    statsOf(supabase, id),
  ]);
  if (error) {
    console.error("Could not load profile preview", error.message);
  }
  if (error || !data || !stats) {
    return null;
  }
  const row = data as unknown as {
    id: string;
    full_name: string;
    avatar_url: string | null;
    departments: { code: string } | null;
  };
  return {
    id: row.id,
    name: row.full_name,
    avatarUrl: row.avatar_url,
    departmentCode: row.departments?.code ?? null,
    stats,
  };
}

export async function getDepartments(): Promise<Department[]> {
  const supabase = await requireSession();
  const { data, error } = await supabase
    .from("departments")
    .select("id, code")
    .order("sort_order");
  if (error) {
    throw new Error(`Could not load departments: ${error.message}`);
  }
  return data as Department[];
}

export async function getActiveCampaign(): Promise<Campaign | null> {
  const supabase = await requireSession();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("campaigns")
    .select("starts_at, ends_at")
    .lte("starts_at", now)
    .gt("ends_at", now)
    .maybeSingle();
  if (error) {
    throw new Error(`Could not load the campaign: ${error.message}`);
  }
  return data
    ? { startsAt: data.starts_at as string, endsAt: data.ends_at as string }
    : null;
}

export async function getSpotlight(): Promise<SpotlightData> {
  const supabase = await requireSession();
  const [people, latest] = await Promise.all([
    supabase
      .from("kudo_spotlight")
      .select("recipient_id, recipient_name, kudos, latest_kudo_id, latest_at")
      .order("kudos", { ascending: false })
      .order("recipient_id")
      .limit(SPOTLIGHT_PEOPLE_MAX),
    supabase
      .from("kudos_feed")
      .select("id, created_at, recipient_name", { count: "exact" })
      .eq("status", "public")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(TICKER_SIZE),
  ]);
  const error = people.error ?? latest.error;
  if (error) {
    throw new Error(`Could not load the spotlight: ${error.message}`);
  }
  return {
    total: latest.count ?? 0,
    people: (people.data ?? []).map((row) => ({
      id: row.recipient_id as string,
      name: row.recipient_name as string,
      kudos: row.kudos as number,
      latestKudoId: row.latest_kudo_id as string,
      latestAt: row.latest_at as string,
    })),
    ticker: (latest.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.recipient_name as string,
      at: row.created_at as string,
    })),
  };
}
