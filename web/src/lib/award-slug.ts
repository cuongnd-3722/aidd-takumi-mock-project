export const AWARD_SLUGS = [
  "top-talent",
  "top-project",
  "top-project-leader",
  "best-manager",
  "signature-2025-creator",
  "mvp",
] as const;

export type AwardSlug = (typeof AWARD_SLUGS)[number];

export const DEFAULT_AWARD_SLUG: AwardSlug = "top-talent";

export function isAwardSlug(value: string): value is AwardSlug {
  return AWARD_SLUGS.some((slug) => slug === value);
}

export function resolveAwardSlug(hash: string): AwardSlug {
  const candidate = hash.startsWith("#") ? hash.slice(1) : hash;
  return isAwardSlug(candidate) ? candidate : DEFAULT_AWARD_SLUG;
}
