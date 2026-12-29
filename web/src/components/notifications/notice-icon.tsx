import type { NotificationType } from "@/lib/notifications";

const ICONS: Record<NotificationType, { color: string; path: string }> = {
  kudo_received: {
    color: "#4c8dff",
    path: "M4 7h20v9M4 7v16h11M4 7l10 8 10-8M19 23h9m-9 0 3-3m-3 3 3 3",
  },
  heart: {
    color: "#ff5a4d",
    path: "M16 27S4 19.500 4 11.500A6.500 6.500 0 0 1 16 8a6.500 6.500 0 0 1 12 3.500c0 1.700-.500 3.300-1.300 4.800M24 20v8m-4-4h8",
  },
  secret_box: {
    color: "#ffea9e",
    path: "M5 14h22v13H5zM3 9h26v5H3zM16 9v18M16 9c-2-5-8-5-8-2s4 2 8 2zm0 0c2-5 8-5 8-2s-4 2-8 2z",
  },
  rank_up: {
    color: "#22d3ee",
    path: "m16 4 3.700 7.600 8.300 1.200-6 5.900 1.400 8.300-7.400-3.900L8.600 27l1.400-8.300-6-5.900 8.300-1.200z",
  },
  kudo_hidden: {
    color: "#facc15",
    path: "M16 5 3 27h26zM16 13v7m0 3.500v.500",
  },
  all_icons: {
    color: "#22c55e",
    path: "M26 14V5H5v22h10M10 11h11M10 16h11M10 21h5m5 3 3 3 6-6",
  },
};

export function NoticeIcon({ type }: { type: NotificationType }) {
  const icon = ICONS[type];
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className="size-8 shrink-0"
      fill="none"
      stroke={icon.color}
      strokeWidth="2.500"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icon.path} />
    </svg>
  );
}
