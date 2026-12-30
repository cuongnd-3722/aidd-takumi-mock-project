import "server-only";
import { forbidden } from "next/navigation";
import {
  dayRange,
  type AdminKudo,
  type AdminUser,
  type Campaign,
  type KudoFilters,
  type OverviewRow,
  type Paged,
  type UserFilters,
} from "@/lib/admin";
import { requireAdmin, requireSession } from "./session";

type Failure = { code?: string; message: string };

function refuse(what: string, error: Failure): never {
  if (error.code === "42501") {
    forbidden();
  }
  throw new Error(`Could not load ${what}: ${error.message}`);
}

async function adminClient() {
  await requireAdmin();
  return requireSession();
}

export async function getOverview(
  from: string,
  to: string,
): Promise<OverviewRow[]> {
  const supabase = await adminClient();
  const range = dayRange(from, to);
  const { data, error } = await supabase.rpc("admin_overview", {
    p_from: range.from,
    p_to: range.to,
  });
  if (error) {
    refuse("the overview", error);
  }
  return (data as Record<string, unknown>[]).map((row) => ({
    unit: String(row.unit),
    members: Number(row.members),
    sent: Number(row.kudos_sent),
    received: Number(row.kudos_received),
    active: Number(row.active_users),
    boxes: Number(row.boxes),
  }));
}

export async function getAdminKudos(
  filters: KudoFilters,
  limit: number,
  offset: number,
): Promise<Paged<AdminKudo>> {
  const supabase = await adminClient();
  const range = dayRange(filters.from, filters.to);
  const { data, error } = await supabase.rpc("admin_kudos", {
    p_sender: filters.sender || null,
    p_receiver: filters.receiver || null,
    p_status: filters.status,
    p_search: filters.search || null,
    p_from: range.from,
    p_to: range.to,
    p_limit: limit,
    p_offset: offset,
  });
  if (error) {
    refuse("the kudos", error);
  }
  const rows = data as Record<string, unknown>[];
  return {
    total: Number(rows[0]?.total ?? 0),
    items: rows.map((row) => ({
      id: String(row.id),
      createdAt: String(row.created_at),
      senderName: String(row.sender_name),
      nickname: row.is_anonymous ? String(row.anonymous_nickname ?? "") : null,
      recipientName: String(row.recipient_name),
      title: String(row.title),
      bodyText: String(row.body_text),
      hashtags: (row.hashtags as string[] | null) ?? [],
      heartPoints: Number(row.heart_points),
      status: row.status === "spam" ? "spam" : "public",
    })),
  };
}

export async function getAdminUsers(
  filters: UserFilters,
  limit: number,
  offset: number,
): Promise<Paged<AdminUser>> {
  const supabase = await adminClient();
  const { data, error } = await supabase.rpc("admin_users", {
    p_department: filters.unit,
    p_level: filters.level,
    p_role: filters.role,
    p_search: filters.search || null,
    p_limit: limit,
    p_offset: offset,
  });
  if (error) {
    refuse("the users", error);
  }
  const rows = data as Record<string, unknown>[];
  return {
    total: Number(rows[0]?.total ?? 0),
    items: rows.map((row) => ({
      id: String(row.id),
      name: String(row.full_name),
      email: String(row.email),
      unit: (row.unit as string | null) ?? null,
      sent: Number(row.kudos_sent),
      received: Number(row.kudos_received),
      heartPoints: Number(row.heart_points),
      level: Number(row.level),
      badges: Number(row.badges),
      sixBadgesAt: (row.six_badges_at as string | null) ?? null,
      lastLoginAt: (row.last_login_at as string | null) ?? null,
      role: row.role === "admin" ? "admin" : "user",
    })),
  };
}

export async function getCampaigns(): Promise<Campaign[]> {
  const supabase = await adminClient();
  const { data, error } = await supabase
    .from("campaigns")
    .select("id, name, starts_at, ends_at")
    .order("starts_at", { ascending: false });
  if (error) {
    refuse("the campaigns", error);
  }
  const now = Date.now();
  return (data ?? []).map((row) => ({
    id: row.id as number,
    name: row.name as string,
    startsAt: row.starts_at as string,
    endsAt: row.ends_at as string,
    past: Date.parse(row.ends_at as string) <= now,
  }));
}

export async function getUnits(): Promise<{ id: number; code: string }[]> {
  const supabase = await adminClient();
  const { data, error } = await supabase
    .from("departments")
    .select("id, code")
    .order("sort_order");
  if (error) {
    refuse("the units", error);
  }
  return (data ?? []) as { id: number; code: string }[];
}
