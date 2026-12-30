export const ADMIN_PAGE_SIZE = 10;
export const KUDO_STATUSES = ["public", "spam"] as const;
export type KudoStatus = (typeof KUDO_STATUSES)[number];
export const ROLES = ["user", "admin"] as const;
export type Role = (typeof ROLES)[number];

export type Params = Record<string, string | string[] | undefined>;
export type DayRange = { from: string | null; to: string | null };
export type KudoFilters = {
  sender: string;
  receiver: string;
  status: KudoStatus | null;
  search: string;
  from: string;
  to: string;
  page: number;
};
export type UserFilters = {
  unit: number | null;
  level: number | null;
  role: Role | null;
  search: string;
  page: number;
};
export type CampaignInput = { name: string; startsAt: string; endsAt: string };
export type Campaign = {
  id: number;
  name: string;
  startsAt: string;
  endsAt: string;
  past: boolean;
};
export type OverviewRow = {
  unit: string;
  members: number;
  sent: number;
  received: number;
  active: number;
  boxes: number;
};
export type AdminKudo = {
  id: string;
  createdAt: string;
  senderName: string;
  nickname: string | null;
  recipientName: string;
  title: string;
  bodyText: string;
  hashtags: string[];
  heartPoints: number;
  status: KudoStatus;
};
export type AdminUser = {
  id: string;
  name: string;
  email: string;
  unit: string | null;
  sent: number;
  received: number;
  heartPoints: number;
  level: number;
  badges: number;
  sixBadgesAt: string | null;
  lastLoginAt: string | null;
  role: Role;
};
export type Paged<T> = { items: T[]; total: number };
export const EXPORT_BATCH = 500;
export const EXPORT_MAX = 20_000;
export type CampaignError =
  | "name"
  | "range"
  | "overlap"
  | "past"
  | "ended"
  | "started"
  | "missing"
  | "unknown";

const VIETNAM_OFFSET = "+07:00";
const VIETNAM_MS = 7 * 3_600_000;
const DAY_MS = 86_400_000;
const TEXT_MAX = 100;

const pad = (value: number) => String(value).padStart(2, "0");
const text = (value: unknown): string =>
  typeof value === "string" ? value.trim().slice(0, TEXT_MAX) : "";
const whole = (value: unknown, min: number, max: number): number | null => {
  if (typeof value !== "string" || !/^\d{1,6}$/.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return parsed >= min && parsed <= max ? parsed : null;
};
const oneOf = <T extends string>(
  options: readonly T[],
  value: unknown,
): T | null => options.find((option) => option === value) ?? null;

export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value)
  );
}

export function dayRange(from: unknown, to: unknown): DayRange {
  const startOf = (day: string) =>
    new Date(`${day}T00:00:00${VIETNAM_OFFSET}`).getTime();
  return {
    from: isDay(from) ? new Date(startOf(from)).toISOString() : null,
    to: isDay(to) ? new Date(startOf(to) + DAY_MS).toISOString() : null,
  };
}

export function parsePage(value: unknown): number {
  return whole(value, 1, 999_999) ?? 1;
}

export function pageCount(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size));
}

export function pageWindow(page: number, pages: number): (number | null)[] {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((value) => value >= 1 && value <= pages)
    .sort((a, b) => a - b);
  return shown.flatMap((value, index) => {
    const gap = index === 0 ? 0 : value - shown[index - 1] - 1;
    if (gap === 1) {
      return [value - 1, value];
    }
    return gap > 1 ? [null, value] : [value];
  });
}

export function parseKudoFilters(params: Params): KudoFilters {
  return {
    sender: text(params.sender),
    receiver: text(params.receiver),
    status: oneOf(KUDO_STATUSES, params.status),
    search: text(params.q),
    from: isDay(params.from) ? params.from : "",
    to: isDay(params.to) ? params.to : "",
    page: parsePage(params.page),
  };
}

export function parseUserFilters(params: Params): UserFilters {
  return {
    unit: whole(params.unit, 1, 32_767),
    level: whole(params.level, 0, 3),
    role: oneOf(ROLES, params.role),
    search: text(params.q),
    page: parsePage(params.page),
  };
}

export function toQuery(
  values: Record<string, string | number | null | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (
      value !== null &&
      value !== undefined &&
      value !== "" &&
      !(key === "page" && value === 1)
    ) {
      query.set(key, String(value));
    }
  }
  const built = query.toString();
  return built ? `?${built}` : "";
}

export function checkCampaign(input: CampaignInput): CampaignError | null {
  const name = input.name.trim();
  if (name.length < 1 || name.length > TEXT_MAX) {
    return "name";
  }
  const starts = Date.parse(input.startsAt);
  const ends = Date.parse(input.endsAt);
  if (Number.isNaN(starts) || Number.isNaN(ends)) {
    return "missing";
  }
  return ends > starts ? null : "range";
}

export function campaignErrorOf(message: string): CampaignError {
  const known: [string, CampaignError][] = [
    ["CAMPAIGN_OVERLAP", "overlap"],
    ["CAMPAIGN_PAST", "past"],
    ["CAMPAIGN_ENDED", "ended"],
    ["CAMPAIGN_STARTED", "started"],
    ["CAMPAIGN_RANGE", "range"],
    ["CAMPAIGN_NAME", "name"],
  ];
  return known.find(([code]) => message.includes(code))?.[1] ?? "unknown";
}

function vietnamParts(
  iso: string | null,
): { day: string; time: string } | null {
  const at = iso === null ? Number.NaN : Date.parse(iso);
  if (Number.isNaN(at)) {
    return null;
  }
  const local = new Date(at + VIETNAM_MS);
  return {
    day: `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`,
    time: `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`,
  };
}

export function formatMoment(iso: string | null): string {
  const parts = vietnamParts(iso);
  if (!parts) {
    return "";
  }
  const [year, month, day] = parts.day.split("-");
  return `${day}/${month}/${year} - ${parts.time}`;
}

export function localInputValue(iso: string): string {
  const parts = vietnamParts(iso);
  return parts ? `${parts.day}T${parts.time}` : "";
}

export function fromLocalInput(value: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match || !isDay(match[1])) {
    return null;
  }
  return new Date(`${value}:00${VIETNAM_OFFSET}`).toISOString();
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

export async function collectPages<T>(
  load: (limit: number, offset: number) => Promise<Paged<T>>,
): Promise<T[]> {
  const rows: T[] = [];
  while (rows.length < EXPORT_MAX) {
    const page = await load(EXPORT_BATCH, rows.length);
    rows.push(...page.items);
    if (page.items.length === 0 || rows.length >= page.total) {
      break;
    }
  }
  return rows.slice(0, EXPORT_MAX);
}
