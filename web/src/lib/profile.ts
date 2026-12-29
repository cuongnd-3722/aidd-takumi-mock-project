export type ProfileTab = "received" | "sent";

export const BADGES = [
  "revival",
  "touch-of-light",
  "stay-gold",
  "flow-to-horizon",
  "beyond-the-boundary",
  "root-further",
] as const;
export type Badge = (typeof BADGES)[number];

export const BADGE_NAMES: Record<Badge, string> = {
  revival: "REVIVAL",
  "touch-of-light": "TOUCH OF LIGHT",
  "stay-gold": "STAY GOLD",
  "flow-to-horizon": "FLOW TO HORIZON",
  "beyond-the-boundary": "BEYOND THE BOUNDARY",
  "root-further": "ROOT FURTHER",
};

export function parseProfileTab(
  value: string | string[] | undefined,
): ProfileTab {
  return value === "sent" ? "sent" : "received";
}

export function profileHref(tab: ProfileTab): string {
  return tab === "sent" ? "/profile?tab=sent" : "/profile";
}

export function canEditKudo(kudo: {
  isMine: boolean;
  status: "public" | "spam";
}): boolean {
  return kudo.isMine && kudo.status === "public";
}

export function removedPaths(before: string[], after: string[]): string[] {
  const kept = new Set(after);
  return before.filter((path) => !kept.has(path));
}

export function sameMembers(
  a: readonly (string | number)[],
  b: readonly (string | number)[],
): boolean {
  const other = new Set(b);
  return a.length === b.length && a.every((item) => other.has(item));
}
