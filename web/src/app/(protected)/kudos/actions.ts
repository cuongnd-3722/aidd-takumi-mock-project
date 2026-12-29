"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import {
  BODY_HTML_MAX,
  checkImageFile,
  invalidFields,
  KUDO_LIMITS,
  searchPattern,
  sendErrorOf,
  type SendError,
} from "@/lib/kudo-form";
import { prepareKudoBody } from "@/lib/kudos";
import { isKudoId, parseBoardFilters } from "@/lib/kudos-board";
import { parseBoxResult, type BoxResult } from "@/lib/secret-box";
import type { SpotlightData } from "@/lib/spotlight-layout";
import {
  getFeedPage,
  getKudo,
  getProfileKudos,
  getProfilePreview,
  getSpotlight,
  type BoardKudo,
  type FeedPage,
  type ProfilePreview,
} from "@/server/kudos";
import { getCurrentProfile, requireSession } from "@/server/session";

const BUCKET = "kudo-images";
const IMAGE_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FORMATS = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export type PersonOption = {
  id: string;
  name: string;
  avatarUrl: string | null;
  departmentCode: string | null;
};

export async function searchPeopleAction(
  query: unknown,
): Promise<PersonOption[]> {
  const pattern = typeof query === "string" ? searchPattern(query) : null;
  if (!pattern) {
    return [];
  }
  const me = await getCurrentProfile();
  const supabase = await requireSession();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, departments(code)")
    .ilike("full_name", pattern)
    .neq("id", me.id)
    .order("full_name")
    .limit(8);
  if (error) {
    console.error("searchPeopleAction failed:", error.message);
    return [];
  }
  return (
    data as unknown as {
      id: string;
      full_name: string;
      avatar_url: string | null;
      departments: { code: string } | null;
    }[]
  ).map((row) => ({
    id: row.id,
    name: row.full_name,
    avatarUrl: row.avatar_url,
    departmentCode: row.departments?.code ?? null,
  }));
}

export type UploadResult =
  { ok: true; path: string } | { ok: false; error: "type" | "size" | "failed" };

export async function uploadKudoImageAction(
  form: FormData,
): Promise<UploadResult> {
  const supabase = await requireSession();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return { ok: false, error: "failed" };
  }
  const problem = checkImageFile(file);
  if (problem) {
    return { ok: false, error: problem };
  }
  const format = FORMATS[file.type as keyof typeof FORMATS];
  let clean: Buffer;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 40_000_000,
    });
    if ((await image.metadata()).format !== format) {
      return { ok: false, error: "type" };
    }
    clean = await image
      .rotate()
      .resize({
        width: 2000,
        height: 2000,
        fit: "inside",
        withoutEnlargement: true,
      })
      .toFormat(format)
      .toBuffer();
  } catch {
    return { ok: false, error: "type" };
  }
  if (clean.length > KUDO_LIMITS.imageBytes) {
    return { ok: false, error: "size" };
  }
  const path = randomUUID();
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, clean, { contentType: file.type });
  if (error) {
    console.error("uploadKudoImageAction failed:", error.message);
    return { ok: false, error: "failed" };
  }
  return { ok: true, path };
}

export async function removeKudoImageAction(path: unknown): Promise<void> {
  const supabase = await requireSession();
  if (typeof path === "string" && IMAGE_PATH.test(path)) {
    const { error } = await supabase.storage.from(BUCKET).remove([path]);
    if (error) {
      console.error("removeKudoImageAction failed:", error.message);
    }
  }
}

export type SendKudoInput = {
  recipientId: string;
  title: string;
  bodyHtml: string;
  hashtagIds: number[];
  imagePaths: string[];
  isAnonymous: boolean;
  nickname: string;
};

export type SendResult = { ok: true } | { ok: false; error: SendError };

function isSendInput(input: unknown): input is SendKudoInput {
  if (typeof input !== "object" || input === null) {
    return false;
  }
  const value = input as Record<string, unknown>;
  return (
    typeof value.recipientId === "string" &&
    typeof value.title === "string" &&
    typeof value.bodyHtml === "string" &&
    Array.isArray(value.hashtagIds) &&
    value.hashtagIds.every((id) => Number.isInteger(id)) &&
    Array.isArray(value.imagePaths) &&
    value.imagePaths.every(
      (path) => typeof path === "string" && IMAGE_PATH.test(path),
    ) &&
    typeof value.isAnonymous === "boolean" &&
    typeof value.nickname === "string"
  );
}

function bodyOf(bodyHtml: string): { html: string; text: string } | null {
  if (bodyHtml.length > BODY_HTML_MAX) {
    return null;
  }
  const body = prepareKudoBody(bodyHtml);
  return body.html.length > BODY_HTML_MAX ? null : body;
}

function failed(action: string, message: string): SendResult {
  const known = sendErrorOf(message);
  if (known === "unknown") {
    console.error(`${action} failed:`, message);
  }
  return { ok: false, error: known };
}

export type UpdateKudoInput = Pick<SendKudoInput, "title" | "bodyHtml" | "hashtagIds" | "imagePaths"> & { id: string };

export async function updateKudoAction(input: unknown): Promise<SendResult> {
  const supabase = await requireSession();
  const draft = { recipientId: "", isAnonymous: false, nickname: "", ...(input as object | null) };
  if (!isSendInput(draft) || !("id" in draft) || typeof draft.id !== "string" || !isKudoId(draft.id)) {
    return { ok: false, error: "unknown" };
  }
  const body = bodyOf(draft.bodyHtml);
  if (!body) {
    return { ok: false, error: "bodyFormat" };
  }
  const [invalid] = invalidFields({
    recipientId: draft.id,
    title: draft.title,
    bodyText: body.text,
    hashtagIds: draft.hashtagIds,
    imageCount: draft.imagePaths.length,
    isAnonymous: false,
    nickname: "",
  });
  if (invalid) {
    return { ok: false, error: invalid };
  }
  const { error } = await supabase.rpc("update_kudo", {
    p_id: draft.id,
    p_title: draft.title,
    p_body_html: body.html,
    p_body_text: body.text,
    p_hashtag_ids: draft.hashtagIds,
    p_image_paths: draft.imagePaths,
  });
  if (error) {
    return failed("updateKudoAction", error.message);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function loadProfileKudosAction(tab: unknown, id: unknown, cursor: unknown): Promise<FeedPage> {
  const from = typeof cursor === "string" ? cursor : null;
  if (tab === "sent") {
    return getProfileKudos({ tab: "sent" }, from);
  }
  if (typeof id === "string" && isKudoId(id)) {
    return getProfileKudos({ tab: "received", id }, from);
  }
  await requireSession();
  return { kudos: [], nextCursor: null };
}

export async function sendKudoAction(input: unknown): Promise<SendResult> {
  const supabase = await requireSession();
  if (!isSendInput(input)) {
    return { ok: false, error: "unknown" };
  }
  const body = bodyOf(input.bodyHtml);
  if (!body) {
    return { ok: false, error: "bodyFormat" };
  }
  const [invalid] = invalidFields({
    recipientId: input.recipientId,
    title: input.title,
    bodyText: body.text,
    hashtagIds: input.hashtagIds,
    imageCount: input.imagePaths.length,
    isAnonymous: input.isAnonymous,
    nickname: input.nickname,
  });
  if (invalid) {
    return { ok: false, error: invalid };
  }
  const { error } = await supabase.rpc("send_kudo", {
    p_recipient: input.recipientId,
    p_title: input.title,
    p_body_html: body.html,
    p_body_text: body.text,
    p_hashtag_ids: input.hashtagIds,
    p_image_paths: input.imagePaths,
    p_is_anonymous: input.isAnonymous,
    p_nickname: input.isAnonymous ? input.nickname : null,
  });
  if (error) {
    return failed("sendKudoAction", error.message);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export type HeartResult =
  { ok: true; heartedByMe: boolean; heartPoints: number } | { ok: false };

export async function toggleHeartAction(id: unknown): Promise<HeartResult> {
  const supabase = await requireSession();
  if (typeof id !== "string" || !isKudoId(id)) {
    return { ok: false };
  }
  const { data, error } = await supabase
    .rpc("toggle_heart", { p_kudo: id })
    .single();
  if (error) {
    return { ok: false };
  }
  const row = data as { hearted: boolean; heart_points: number };
  return { ok: true, heartedByMe: row.hearted, heartPoints: row.heart_points };
}

export async function loadFeedPageAction(
  filters: unknown,
  cursor: unknown,
): Promise<FeedPage> {
  const query = (filters ?? {}) as Record<string, unknown>;
  const asText = (value: unknown) =>
    typeof value === "number" ? String(value) : undefined;
  return getFeedPage(
    parseBoardFilters({
      hashtag: asText(query.hashtagId),
      department: asText(query.departmentId),
    }),
    typeof cursor === "string" ? cursor : null,
  );
}

export async function profilePreviewAction(
  id: unknown,
): Promise<ProfilePreview | null> {
  return typeof id === "string" ? getProfilePreview(id) : null;
}

export async function loadKudoAction(id: unknown): Promise<BoardKudo | null> {
  return typeof id === "string" ? getKudo(id) : null;
}

export async function spotlightAction(): Promise<SpotlightData> {
  return getSpotlight();
}

export type OpenBoxResult = { ok: true; result: BoxResult } | { ok: false; error: "empty" | "unknown" };

export async function openSecretBoxAction(): Promise<OpenBoxResult> {
  const supabase = await requireSession();
  const { data, error } = await supabase.rpc("open_secret_box").single();
  if (error) {
    if (error.message.includes("NO_SECRET_BOX")) {
      revalidatePath("/", "layout");
      return { ok: false, error: "empty" };
    }
    console.error("openSecretBoxAction failed:", error.message);
    return { ok: false, error: "unknown" };
  }
  revalidatePath("/", "layout");
  const result = parseBoxResult(data);
  return result ? { ok: true, result } : { ok: false, error: "unknown" };
}
