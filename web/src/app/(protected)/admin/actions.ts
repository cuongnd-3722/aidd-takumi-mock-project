"use server";

import { revalidatePath } from "next/cache";
import {
  campaignErrorOf,
  checkCampaign,
  isUuid,
  KUDO_STATUSES,
  ROLES,
  type CampaignError,
} from "@/lib/admin";
import { requireAdmin, requireSession } from "@/server/session";

export type AdminResult = { ok: boolean };
export type CampaignResult = { ok: true } | { ok: false; error: CampaignError };

const includes = <T extends string>(
  options: readonly T[],
  value: unknown,
): value is T => options.some((option) => option === value);

async function adminClient() {
  await requireAdmin();
  return requireSession();
}

export async function setKudoStatusAction(
  id: unknown,
  status: unknown,
): Promise<AdminResult> {
  const supabase = await adminClient();
  if (!isUuid(id) || !includes(KUDO_STATUSES, status)) {
    return { ok: false };
  }
  const { error } = await supabase.rpc("set_kudo_status", {
    p_id: id,
    p_status: status,
  });
  if (error) {
    console.error("setKudoStatusAction failed:", error.message);
    return { ok: false };
  }
  revalidatePath("/admin/review");
  return { ok: true };
}

export async function setUserRoleAction(
  id: unknown,
  role: unknown,
): Promise<AdminResult> {
  const supabase = await adminClient();
  if (!isUuid(id) || !includes(ROLES, role)) {
    return { ok: false };
  }
  const { error } = await supabase.rpc("set_user_role", {
    p_user: id,
    p_role: role,
  });
  if (error) {
    console.error("setUserRoleAction failed:", error.message);
    return { ok: false };
  }
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function saveCampaignAction(
  id: unknown,
  input: unknown,
): Promise<CampaignResult> {
  const supabase = await adminClient();
  const fields = (
    typeof input === "object" && input !== null ? input : {}
  ) as Record<string, unknown>;
  const campaign = {
    name: typeof fields.name === "string" ? fields.name : "",
    startsAt: typeof fields.startsAt === "string" ? fields.startsAt : "",
    endsAt: typeof fields.endsAt === "string" ? fields.endsAt : "",
  };
  if (
    id !== null &&
    !(typeof id === "number" && Number.isInteger(id) && id > 0)
  ) {
    return { ok: false, error: "unknown" };
  }
  const problem = checkCampaign(campaign);
  if (problem) {
    return { ok: false, error: problem };
  }
  const { error } = await supabase.rpc("save_campaign", {
    p_id: id,
    p_name: campaign.name,
    p_starts: new Date(campaign.startsAt).toISOString(),
    p_ends: new Date(campaign.endsAt).toISOString(),
  });
  if (error) {
    const known = campaignErrorOf(error.message);
    if (known === "unknown") {
      console.error("saveCampaignAction failed:", error.message);
    }
    return { ok: false, error: known };
  }
  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function deleteCampaignAction(
  id: unknown,
): Promise<CampaignResult> {
  const supabase = await adminClient();
  if (!(typeof id === "number" && Number.isInteger(id) && id > 0)) {
    return { ok: false, error: "unknown" };
  }
  const { error } = await supabase.rpc("delete_campaign", { p_id: id });
  if (error) {
    const known = campaignErrorOf(error.message);
    if (known === "unknown") {
      console.error("deleteCampaignAction failed:", error.message);
    }
    return { ok: false, error: known };
  }
  revalidatePath("/admin/settings");
  return { ok: true };
}
