import { KUDO_IMAGE_TYPES, KUDO_LIMITS } from "./kudo-limits";

export type KudoDraft = {
  recipientId: string | null;
  title: string;
  bodyText: string;
  hashtagIds: number[];
  imageCount: number;
  isAnonymous: boolean;
  nickname: string;
};

export type KudoField = "recipient" | "title" | "body" | "hashtags" | "images" | "nickname";
export type LinkErrors = { text?: "required" | "tooLong"; url?: "required" | "invalid" };
export type SendError = KudoField | "bodyFormat" | "session" | "notYours" | "locked" | "unknown";

export { KUDO_IMAGE_TYPES, KUDO_LIMITS };

const INVISIBLE = /[\u200B-\u200D\uFEFF]/g;

function visible(text: string): string {
  return text.replace(INVISIBLE, "").trim();
}

export function textLength(text: string): number {
  return [...visible(text)].length;
}

function within(text: string, max: number): boolean {
  const length = textLength(text);
  return length >= 1 && length <= max;
}

export function invalidFields(draft: KudoDraft): KudoField[] {
  const checks: [KudoField, boolean][] = [
    ["recipient", draft.recipientId !== null],
    ["title", within(draft.title, KUDO_LIMITS.title)],
    ["body", within(draft.bodyText, KUDO_LIMITS.body)],
    ["hashtags", draft.hashtagIds.length >= 1 && draft.hashtagIds.length <= KUDO_LIMITS.hashtags],
    ["images", draft.imageCount <= KUDO_LIMITS.images],
    ["nickname", !draft.isAnonymous || within(draft.nickname, KUDO_LIMITS.nickname)],
  ];
  return checks.filter(([, valid]) => !valid).map(([field]) => field);
}

export function toggleHashtag(selected: number[], id: number): number[] {
  if (selected.includes(id)) {
    return selected.filter((current) => current !== id);
  }
  return selected.length >= KUDO_LIMITS.hashtags ? selected : [...selected, id];
}

const COUNT = new Intl.NumberFormat("vi-VN");

export function formatCounter(count: number): string {
  return `${COUNT.format(count)}/${COUNT.format(KUDO_LIMITS.body)}`;
}

const LINK_LIMITS = { text: 100, urlMin: 5, urlMax: 2048 };
export const BODY_HTML_MAX = 20000;

function isWebAddress(url: string): boolean {
  if (url.length < LINK_LIMITS.urlMin || url.length > LINK_LIMITS.urlMax || !URL.canParse(url)) {
    return false;
  }
  return /^https?:\/\//i.test(url);
}

export function validateLink(link: { text: string; url: string }): LinkErrors {
  const errors: LinkErrors = {};
  const text = link.text.trim();
  const url = link.url.trim();
  if (!text) {
    errors.text = "required";
  } else if (text.length > LINK_LIMITS.text) {
    errors.text = "tooLong";
  }
  if (!url) {
    errors.url = "required";
  } else if (!isWebAddress(url)) {
    errors.url = "invalid";
  }
  return errors;
}

export function checkImageFile(file: { type: string; size: number }): "type" | "size" | null {
  if (!(KUDO_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "type";
  }
  return file.size > KUDO_LIMITS.imageBytes ? "size" : null;
}

export function searchPattern(query: string): string | null {
  const trimmed = query.trim().slice(0, 50);
  return trimmed ? `%${trimmed.replace(/[\\%_]/g, (character) => `\\${character}`)}%` : null;
}

const SEND_ERRORS: Record<string, SendError> = {
  KUDO_SELF: "recipient",
  KUDO_RECIPIENT: "recipient",
  KUDO_TITLE: "title",
  KUDO_BODY: "body",
  KUDO_HASHTAGS: "hashtags",
  KUDO_IMAGES: "images",
  KUDO_NICKNAME: "nickname",
  NOT_SIGNED_IN: "session",
  KUDO_NOT_YOURS: "notYours",
  KUDO_LOCKED: "locked",
};

export function sendErrorOf(message: string | undefined): SendError {
  return SEND_ERRORS[message ?? ""] ?? "unknown";
}

export function alertFor(missing: KudoField[], bodyText: string): "missing" | KudoField | null {
  if (missing.length === 0) {
    return null;
  }
  const empty =
    missing.includes("recipient") || missing.includes("hashtags") || (missing.includes("body") && textLength(bodyText) === 0);
  return empty ? "missing" : missing[0];
}
