import sanitizeHtml from "sanitize-html";

export type FeedRow = {
  id: string;
  status: "public" | "spam";
  title: string;
  body_html: string;
  body_text: string;
  is_anonymous: boolean;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
  sender_id: string | null;
  sender_name: string;
  sender_avatar_url: string | null;
  sender_department_code: string | null;
  sender_hero_title: HeroTitle | null;
  sender_star_level: number | null;
  recipient_id: string;
  recipient_name: string;
  recipient_avatar_url: string | null;
  recipient_department_id: number | null;
  recipient_department_code: string | null;
  recipient_hero_title: HeroTitle | null;
  recipient_star_level: number;
  heart_points: number;
  hearted_by_me: boolean;
  hashtag_ids: number[];
  hashtag_names: string[];
  image_paths: string[];
};

export type StatsRow = {
  id: string;
  kudos_received: number;
  kudos_sent: number;
  heart_points: number;
  hero_title: HeroTitle | null;
  star_level: number;
  boxes_opened: number | null;
  boxes_unopened: number | null;
};

export type HeroTitle = "new" | "rising" | "super" | "legend";

export type KudoPerson = {
  id: string | null;
  name: string;
  avatarUrl: string | null;
  departmentCode: string | null;
  heroTitle: HeroTitle | null;
  starLevel: number;
};

export type KudoView = {
  id: string;
  status: "public" | "spam";
  title: string;
  bodyHtml: string;
  bodyText: string;
  isAnonymous: boolean;
  isMine: boolean;
  isEdited: boolean;
  sentAt: string;
  sender: KudoPerson;
  recipient: KudoPerson;
  heartPoints: number;
  heartedByMe: boolean;
  hashtags: { id: number; name: string }[];
  imagePaths: string[];
};

export type ProfileStatsView = {
  kudosReceived: number;
  kudosSent: number;
  heartPoints: number;
  heroTitle: HeroTitle | null;
  starLevel: number;
  boxes: { opened: number; unopened: number } | null;
};

export const KUDO_LIMITS = { title: 100, body: 1000, nickname: 50, hashtags: 5, images: 5, imageBytes: 5 * 1024 * 1024 } as const;
export const KUDO_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const TIME_PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Ho_Chi_Minh",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatKudoTime(iso: string): string {
  const parts = Object.fromEntries(TIME_PARTS.formatToParts(new Date(iso)).map((part) => [part.type, part.value]));
  return `${parts.hour}:${parts.minute} - ${parts.month}/${parts.day}/${parts.year}`;
}

export function toKudoView(row: FeedRow): KudoView {
  const body = prepareKudoBody(row.body_html);
  return {
    id: row.id,
    status: row.status,
    title: row.title,
    bodyHtml: body.html,
    bodyText: body.text,
    isAnonymous: row.is_anonymous,
    isMine: row.is_mine,
    isEdited: new Date(row.updated_at).getTime() > new Date(row.created_at).getTime(),
    sentAt: formatKudoTime(row.created_at),
    sender: {
      id: row.sender_id,
      name: row.sender_name,
      avatarUrl: row.sender_avatar_url,
      departmentCode: row.sender_department_code,
      heroTitle: row.sender_hero_title,
      starLevel: row.sender_star_level ?? 0,
    },
    recipient: {
      id: row.recipient_id,
      name: row.recipient_name,
      avatarUrl: row.recipient_avatar_url,
      departmentCode: row.recipient_department_code,
      heroTitle: row.recipient_hero_title,
      starLevel: row.recipient_star_level,
    },
    heartPoints: row.heart_points,
    heartedByMe: row.hearted_by_me,
    hashtags: row.hashtag_ids.map((id, index) => ({ id, name: row.hashtag_names[index] })),
    imagePaths: row.image_paths,
  };
}

export function toProfileStatsView(row: StatsRow): ProfileStatsView {
  return {
    kudosReceived: row.kudos_received,
    kudosSent: row.kudos_sent,
    heartPoints: row.heart_points,
    heroTitle: row.hero_title,
    starLevel: row.star_level,
    boxes:
      row.boxes_opened === null || row.boxes_unopened === null
        ? null
        : { opened: row.boxes_opened, unopened: row.boxes_unopened },
  };
}

const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function isWebLink(href: string | undefined): href is string {
  if (!href || !URL.canParse(href)) {
    return false;
  }
  return ["http:", "https:"].includes(new URL(href).protocol);
}

const BODY_RULES: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "b", "strong", "i", "em", "s", "ol", "ul", "li", "blockquote", "a", "span"],
  allowedAttributes: { a: ["href", "target", "rel"], span: ["data-mention"] },
  allowedSchemes: ["http", "https"],
  allowProtocolRelative: false,
  transformTags: {
    div: "p",
    a: (tagName, attribs) => {
      const safe: Record<string, string> = isWebLink(attribs.href)
        ? { href: attribs.href, target: "_blank", rel: "noopener noreferrer nofollow" }
        : {};
      return { tagName, attribs: safe };
    },
    span: (tagName, attribs) => {
      const mention = attribs["data-mention"] ?? "";
      const safe: Record<string, string> = USER_ID.test(mention) ? { "data-mention": mention } : {};
      return { tagName, attribs: safe };
    },
  },
};

export function prepareKudoBody(html: string): { html: string; text: string } {
  const clean = sanitizeHtml(html, BODY_RULES);
  const text = sanitizeHtml(clean.replace(/<\/?(p|li|ol|ul|blockquote)>|<br\s*\/?>/g, "\n"), { allowedTags: [], allowedAttributes: {} })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
  return { html: clean, text };
}
