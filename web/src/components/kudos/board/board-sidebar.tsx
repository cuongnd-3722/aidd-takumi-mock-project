import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { HoverCard } from "@/components/ui/hover-card";
import type { ProfileStatsView } from "@/lib/kudos";
import {
  formatCampaignMoment,
  formatCount,
  type Campaign,
} from "@/lib/kudos-board";

const PANEL = "rounded-[17px] border border-gold-line bg-panel p-6";

export async function BoardSidebar({
  stats,
  campaign,
}: {
  stats: ProfileStatsView;
  campaign: Campaign | null;
}) {
  const t = await getTranslations("kudos.board");
  const boxes = stats.boxes ?? { opened: 0, unopened: 0 };
  const start = campaign ? formatCampaignMoment(campaign.startsAt) : null;
  const end = campaign ? formatCampaignMoment(campaign.endsAt) : null;
  const row = (label: string, value: number, extra?: React.ReactNode) => (
    <div className="flex items-center justify-between gap-4">
      <dt className="flex items-center gap-1 text-lg leading-7 font-bold sm:text-[22px]">
        {label}
        {extra}
      </dt>
      <dd className="text-[32px] leading-10 font-bold text-gold">
        {formatCount(value)}
      </dd>
    </div>
  );

  return (
    <aside
      aria-label={t("stats.label")}
      className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
    >
      <div className={PANEL}>
        <dl className="flex flex-col gap-4">
          {row(t("stats.received"), stats.kudosReceived)}
          {row(t("stats.sent"), stats.kudosSent)}
          {row(
            t("stats.hearts"),
            stats.heartPoints,
            campaign && start && end ? (
              <HoverCard
                panelClassName="w-[368px]"
                content={
                  <span className="flex items-start gap-3">
                    <Image
                      src="/assets/kudos/x2.webp"
                      alt=""
                      width={50}
                      height={62}
                      className="shrink-0"
                    />
                    <span className="flex flex-col text-sm leading-5 font-bold">
                      {t("campaign.title")}
                      <span className="text-[#999]">
                        {t("campaign.text", {
                          startTime: start.time,
                          startDate: start.date,
                          endTime: end.time,
                          endDate: end.date,
                        })}
                      </span>
                    </span>
                  </span>
                }
              >
                <span
                  tabIndex={0}
                  className="inline-flex rounded focus-visible:outline-2 focus-visible:outline-gold"
                >
                  <Image
                    src="/assets/kudos/x2.webp"
                    alt={t("campaign.label")}
                    width={26}
                    height={32}
                  />
                </span>
              </HoverCard>
            ) : null,
          )}
          <div className="h-px bg-line" />
          {row(t("stats.opened"), boxes.opened)}
          {row(t("stats.unopened"), boxes.unopened)}
        </dl>
        <Button
          size="lg"
          disabled
          className="mt-6 w-full disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t("stats.open")}
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.500-3-5-3.500-5-1.500S9 7 12 7zm0 0c1.500-3 5-3.500 5-1.500S15 7 12 7z" />
          </svg>
        </Button>
      </div>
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
