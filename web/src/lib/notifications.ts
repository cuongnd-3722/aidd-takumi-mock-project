export const NOTIFICATION_TYPES = [
  "kudo_received",
  "heart",
  "secret_box",
  "rank_up",
  "kudo_hidden",
  "all_icons",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
export const HERO_TITLES = ["new", "rising", "super", "legend"] as const;
export type HeroTitle = (typeof HERO_TITLES)[number];

export type NoticeDetail =
  | { type: "kudo_received"; senderName: string }
  | { type: "heart"; recipientName: string }
  | { type: "secret_box" }
  | { type: "rank_up"; title: HeroTitle; kudos: number }
  | { type: "kudo_hidden" }
  | { type: "all_icons"; gift: string };

export type Notice = NoticeDetail & {
  id: number;
  unread: boolean;
  createdAt: string;
};
export type NoticePage = { items: Notice[]; cursor: number | null };
export type TimeUnit =
  "now" | "minute" | "hour" | "day" | "week" | "month" | "year";

export const NOTICE_PAGE_SIZE = 10;

export type Seen = { ids: number[]; upTo: number };
export const NOTHING_SEEN: Seen = { ids: [], upTo: 0 };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const BADGE_MAX = 99;

const text = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0;
const whole = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

function detailOf(
  type: unknown,
  payload: Record<string, unknown>,
): NoticeDetail | null {
  switch (type) {
    case "secret_box":
    case "kudo_hidden":
      return { type };
    case "kudo_received":
      return text(payload.sender_name)
        ? { type, senderName: payload.sender_name }
        : null;
    case "heart":
      return text(payload.recipient_name)
        ? { type, recipientName: payload.recipient_name }
        : null;
    case "all_icons":
      return text(payload.gift) ? { type, gift: payload.gift } : null;
    case "rank_up": {
      const title = HERO_TITLES.find(
        (candidate) => candidate === payload.title,
      );
      return title && whole(payload.kudos)
        ? { type, title, kudos: payload.kudos }
        : null;
    }
    default:
      return null;
  }
}

export function parseNotice(row: unknown): Notice | null {
  if (typeof row !== "object" || row === null) {
    return null;
  }
  const {
    id,
    type,
    payload,
    read_at: readAt,
    created_at: createdAt,
  } = row as Record<string, unknown>;
  if (
    !whole(id) ||
    !text(createdAt) ||
    typeof payload !== "object" ||
    payload === null
  ) {
    return null;
  }
  const detail = detailOf(type, payload as Record<string, unknown>);
  return detail
    ? {
        ...detail,
        id,
        unread: readAt === null || readAt === undefined,
        createdAt,
      }
    : null;
}

export function toNoticePage(rows: unknown[], size: number): NoticePage {
  const kept = rows.slice(0, size);
  const last = kept.at(-1) as { id?: unknown } | undefined;
  return {
    items: kept
      .map(parseNotice)
      .filter((item): item is Notice => item !== null),
    cursor: rows.length > size && whole(last?.id) ? last.id : null,
  };
}

export function relativeTime(
  iso: string,
  now: number,
): { unit: TimeUnit; count: number } {
  const elapsed = now - Date.parse(iso);
  if (!(elapsed >= MINUTE)) {
    return { unit: "now", count: 0 };
  }
  const steps: [TimeUnit, number, number][] = [
    ["minute", MINUTE, HOUR],
    ["hour", HOUR, DAY],
    ["day", DAY, 7 * DAY],
    ["week", 7 * DAY, 30 * DAY],
    ["month", 30 * DAY, 365 * DAY],
  ];
  const step = steps.find(([, , until]) => elapsed < until);
  return step
    ? { unit: step[0], count: Math.floor(elapsed / step[1]) }
    : { unit: "year", count: Math.floor(elapsed / (365 * DAY)) };
}

export function badgeText(unread: number): string {
  if (!(unread >= 1)) {
    return "";
  }
  return unread > BADGE_MAX ? `${BADGE_MAX}+` : String(Math.floor(unread));
}

export function isUnread(notice: Notice, seen: Seen): boolean {
  return (
    notice.unread && notice.id > seen.upTo && !seen.ids.includes(notice.id)
  );
}

export function seeOne(seen: Seen, id: number): Seen {
  return id <= seen.upTo || seen.ids.includes(id)
    ? seen
    : { ...seen, ids: [...seen.ids, id] };
}

export function seeAll(seen: Seen, upTo: number): Seen {
  return upTo <= seen.upTo
    ? seen
    : { ids: seen.ids.filter((id) => id > upTo), upTo };
}

export function parseCursor(value: unknown): number | null {
  return whole(value) && value > 0 ? value : null;
}

export type NoticeMessage = {
  key: string;
  values: Record<string, string | number>;
  title?: HeroTitle;
};

export function noticeMessage(notice: Notice): NoticeMessage {
  switch (notice.type) {
    case "kudo_received":
      return { key: "kudoReceived", values: { name: notice.senderName } };
    case "heart":
      return { key: "heart", values: { name: notice.recipientName } };
    case "all_icons":
      return { key: "allIcons", values: { gift: notice.gift } };
    case "rank_up":
      return {
        key: "rankUp",
        values: { count: notice.kudos },
        title: notice.title,
      };
    case "secret_box":
      return { key: "secretBox", values: {} };
    case "kudo_hidden":
      return { key: "kudoHidden", values: {} };
  }
}
