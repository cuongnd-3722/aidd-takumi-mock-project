import { getTranslations } from "next-intl/server";
import type { NextRequest } from "next/server";
import {
  collectPages,
  formatMoment,
  parseKudoFilters,
  parseUserFilters,
  type Params,
} from "@/lib/admin";
import { toCsv, type CsvCell } from "@/lib/csv";
import { getAdminKudos, getAdminUsers, getOverview } from "@/server/admin";
import { requireAdmin } from "@/server/session";

type Sheet = { headers: string[]; rows: CsvCell[][] };

async function build(kind: string, params: Params): Promise<Sheet | null> {
  const t = await getTranslations("admin");
  if (kind === "overview") {
    const filters = parseKudoFilters(params);
    const rows = await getOverview(filters.from, filters.to);
    return {
      headers: [
        t("overview.no"),
        t("overview.unit"),
        t("overview.members"),
        t("overview.sent"),
        t("overview.received"),
        t("overview.active"),
        t("overview.boxes"),
      ],
      rows: rows.map((row, index) => [
        index + 1,
        row.unit,
        row.members,
        row.sent,
        row.received,
        row.active,
        row.boxes,
      ]),
    };
  }
  if (kind === "review") {
    const filters = parseKudoFilters(params);
    const rows = await collectPages((limit, offset) =>
      getAdminKudos(filters, limit, offset),
    );
    return {
      headers: [
        t("overview.no"),
        t("review.sender"),
        t("review.nickname"),
        t("review.receiver"),
        t("review.kudoTitle"),
        t("review.content"),
        t("review.hashtag"),
        t("review.heart"),
        t("review.status"),
        t("review.sentAt"),
      ],
      rows: rows.map((row, index) => [
        index + 1,
        row.senderName,
        row.nickname,
        row.recipientName,
        row.title,
        row.bodyText,
        row.hashtags.map((tag) => `#${tag}`).join(" "),
        row.heartPoints,
        t(`review.${row.status}`),
        formatMoment(row.createdAt),
      ]),
    };
  }
  if (kind === "users") {
    const filters = parseUserFilters(params);
    const rows = await collectPages((limit, offset) =>
      getAdminUsers(filters, limit, offset),
    );
    return {
      headers: [
        t("overview.no"),
        t("users.user"),
        t("users.email"),
        t("users.unit"),
        t("users.sent"),
        t("users.received"),
        t("users.hearts"),
        t("users.level"),
        t("users.badges"),
        t("users.sixBadges"),
        t("users.lastLogin"),
        t("users.role"),
      ],
      rows: rows.map((row, index) => [
        index + 1,
        row.name,
        row.email,
        row.unit,
        row.sent,
        row.received,
        row.heartPoints,
        row.level,
        row.badges,
        formatMoment(row.sixBadgesAt),
        formatMoment(row.lastLoginAt),
        t(`users.${row.role}`),
      ]),
    };
  }
  return null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ kind: string }> },
) {
  await requireAdmin();
  const { kind } = await params;
  const sheet = await build(
    kind,
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!sheet) {
    return new Response("Not found", { status: 404 });
  }
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(toCsv(sheet.headers, sheet.rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${kind}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
