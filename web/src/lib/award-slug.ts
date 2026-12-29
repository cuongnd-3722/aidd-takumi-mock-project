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

export function resolveAwardSlug(hash: string): AwardSlug {
  const candidate = hash.startsWith("#") ? hash.slice(1) : hash;
  return AWARD_SLUGS.find((slug) => slug === candidate) ?? DEFAULT_AWARD_SLUG;
}
