import { getTranslations } from "next-intl/server";
import type { ProfileStatsView } from "@/lib/kudos";
import type { Campaign } from "@/lib/kudos-board";
import { PANEL, StatsCard } from "../stats-card";

export async function BoardSidebar({
  stats,
  campaign,
}: {
  stats: ProfileStatsView;
  campaign: Campaign | null;
}) {
  const t = await getTranslations("kudos.board");
  return (
    <aside
      aria-label={t("stats.label")}
      className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
    >
      <StatsCard stats={stats} campaign={campaign} />
      <div className={PANEL}>
        <h3 className="text-center text-[22px] leading-7 font-bold text-gold">
          {t("gifts.title")}
        </h3>
        <p className="py-8 text-center text-base leading-6 font-bold tracking-[0.5px] text-[#999]">
          {t("gifts.empty")}
        </p>
      </div>
    </aside>
  );
}
