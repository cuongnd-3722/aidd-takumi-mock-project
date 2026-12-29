export type BoardFilters = {
  hashtagId: number | null;
  departmentId: number | null;
};
export type FeedCursor = { sentAt: string; id: string };
export type Campaign = { startsAt: string; endsAt: string };

export const FEED_PAGE_SIZE = 20;
export const HIGHLIGHT_SIZE = 5;

type Query = Record<string, string | string[] | undefined>;

const SMALL_ID = /^[1-9]\d{0,4}$/;
const SMALL_ID_MAX = 32767;
const KUDO_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const KUDO_PATH = /^\/kudos\/([^/]+)$/;
const TIMESTAMP =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;

function smallId(value: string | string[] | undefined): number | null {
  const first = Array.isArray(value) ? value[0] : value;
  return first !== undefined &&
    SMALL_ID.test(first) &&
    Number(first) <= SMALL_ID_MAX
    ? Number(first)
    : null;
}

export function parseBoardFilters(query: Query): BoardFilters {
  return {
    hashtagId: smallId(query.hashtag),
    departmentId: smallId(query.department),
  };
}

export function boardHref(filters: BoardFilters): string {
  const params = new URLSearchParams();
  if (filters.hashtagId !== null) {
    params.set("hashtag", String(filters.hashtagId));
  }
  if (filters.departmentId !== null) {
    params.set("department", String(filters.departmentId));
  }
  const query = params.toString();
  return query ? `/kudos?${query}` : "/kudos";
}

export function toggleFilter(
  filters: BoardFilters,
  key: keyof BoardFilters,
  id: number,
): BoardFilters {
  return { ...filters, [key]: filters[key] === id ? null : id };
}

export function isKudoId(value: string): boolean {
  return KUDO_ID.test(value);
}

export function kudoIdFromPath(pathname: string): string | null {
  const id = KUDO_PATH.exec(pathname)?.[1];
  return id && isKudoId(id) ? id : null;
}

export function stepIndex(index: number, delta: number, count: number): number {
  return Math.max(0, Math.min(count - 1, index + delta));
}

export function encodeCursor(cursor: FeedCursor): string {
  return Buffer.from(JSON.stringify([cursor.sentAt, cursor.id])).toString(
    "base64url",
  );
}

export function decodeCursor(value: unknown): FeedCursor | null {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,200}$/.test(value)) {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length !== 2) {
    return null;
  }
  const [sentAt, id] = parsed as unknown[];
  if (
    typeof sentAt !== "string" ||
    typeof id !== "string" ||
    !TIMESTAMP.test(sentAt) ||
    Number.isNaN(Date.parse(sentAt)) ||
    !isKudoId(id)
  ) {
    return null;
  }
  return { sentAt, id };
}

export function splitPage<T extends { id: string; created_at: string }>(
  rows: T[],
  size: number,
): { rows: T[]; nextCursor: string | null } {
  if (rows.length <= size) {
    return { rows, nextCursor: null };
  }
  const page = rows.slice(0, size);
  const last = page[page.length - 1];
  return {
    rows: page,
    nextCursor: encodeCursor({ sentAt: last.created_at, id: last.id }),
  };
}

export function toggledHeart(kudo: {
  heartedByMe: boolean;
  heartPoints: number;
}): { heartedByMe: boolean; heartPoints: number } {
  return kudo.heartedByMe
    ? { heartedByMe: false, heartPoints: Math.max(0, kudo.heartPoints - 1) }
    : { heartedByMe: true, heartPoints: kudo.heartPoints + 1 };
}

const COUNT = new Intl.NumberFormat("vi-VN");

export function formatCount(value: number): string {
  return COUNT.format(value);
}

const MOMENT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  hourCycle: "h23",
});

export function formatCampaignMoment(iso: string): {
  time: string;
  date: string;
} {
  const parts = Object.fromEntries(
    MOMENT.formatToParts(new Date(iso)).map((part) => [part.type, part.value]),
  );
  return {
    time: `${parts.hour}:${parts.minute}`,
    date: `${parts.day}/${parts.month}`,
  };
}

export function mergeFeed<T extends { id: string }>(
  current: { kudos: T[]; nextCursor: string | null },
  fresh: { kudos: T[]; nextCursor: string | null },
): { kudos: T[]; nextCursor: string | null } {
  if (fresh.kudos.length === 0 || current.kudos.length <= fresh.kudos.length) {
    return fresh;
  }
  const updated = new Map(fresh.kudos.map((kudo) => [kudo.id, kudo]));
  const known = new Set(current.kudos.map((kudo) => kudo.id));
  return {
    kudos: [...fresh.kudos.filter((kudo) => !known.has(kudo.id)), ...current.kudos.map((kudo) => updated.get(kudo.id) ?? kudo)],
    nextCursor: current.nextCursor,
  };
}
