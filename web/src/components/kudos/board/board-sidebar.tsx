import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/ui/avatar";
import type { GiftRecipient } from "@/server/rewards";
import type { ProfileStatsView } from "@/lib/kudos";
import type { Campaign } from "@/lib/kudos-board";
import { PANEL, StatsCard } from "../stats-card";

type BoardSidebarProps = {
  stats: ProfileStatsView;
  campaign: Campaign | null;
  gifts: GiftRecipient[];
};

export async function BoardSidebar({
  stats,
  campaign,
  gifts,
}: BoardSidebarProps) {
  const t = await getTranslations("kudos.board");
  return (
    <aside
      aria-label={t("stats.label")}
      className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
    >
      <StatsCard stats={stats} campaign={campaign} />
      <section aria-labelledby="gifts-title" className={PANEL}>
        <h3
          id="gifts-title"
          className="text-center text-[22px] leading-7 font-bold text-gold"
        >
          {t("gifts.title")}
        </h3>
        {gifts.length === 0 ? (
          <p className="py-8 text-center text-base leading-6 font-bold tracking-[0.5px] text-[#999]">
            {t("gifts.empty")}
          </p>
        ) : (
          <ul className="mt-6 flex flex-col gap-4">
            {gifts.map((winner) => (
              <li key={winner.id} className="flex min-w-0 items-center gap-3">
                <Avatar name={winner.name} src={winner.avatarUrl} size={48} />
                <span className="flex min-w-0 flex-col">
                  <Link
                    href={`/profile/${winner.id}`}
                    className="truncate text-base leading-6 font-bold tracking-[0.15px] text-gold hover:underline focus-visible:outline-2 focus-visible:outline-gold"
                  >
                    {winner.name}
                  </Link>
                  <span className="text-sm leading-5 font-bold text-[#999]">
                    {t("gifts.got")}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
