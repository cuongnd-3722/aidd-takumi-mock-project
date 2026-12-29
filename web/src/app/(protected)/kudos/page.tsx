import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BoardFilterBar } from "@/components/kudos/board/board-filters";
import { BoardHero } from "@/components/kudos/board/board-hero";
import { BoardProvider } from "@/components/kudos/board/board-provider";
import { BoardSidebar } from "@/components/kudos/board/board-sidebar";
import { HighlightCarousel } from "@/components/kudos/board/highlight-carousel";
import { KudoFeed } from "@/components/kudos/board/kudo-feed";
import { formatCount, parseBoardFilters } from "@/lib/kudos-board";
import { getHashtags } from "@/server/content";
import {
  getActiveCampaign,
  getDepartments,
  getFeedPage,
  getHighlights,
  getKudosTotal,
  getStats,
} from "@/server/kudos";
import { getCurrentProfile } from "@/server/session";

export const metadata: Metadata = { title: "Sun* Kudos" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function SectionHeading({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-2xl leading-8 font-bold">{eyebrow}</p>
      <div className="h-px bg-line" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2
          id={id}
          className="text-[40px] leading-[48px] font-bold tracking-[-0.25px] text-gold sm:text-[57px] sm:leading-[64px]"
        >
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

export default async function KudosBoardPage({ searchParams }: PageProps) {
  const filters = parseBoardFilters(await searchParams);
  const me = await getCurrentProfile();
  const [t, hashtags, departments, highlights, feed, total, stats, campaign] =
    await Promise.all([
      getTranslations("kudos.board"),
      getHashtags(),
      getDepartments(),
      getHighlights(filters),
      getFeedPage(filters, null),
      getKudosTotal(),
      getStats(me.id),
      getActiveCampaign(),
    ]);
  const filterKey = `${filters.hashtagId}-${filters.departmentId}`;

  return (
    <main id="main" className="flex flex-col gap-20 pb-24 sm:gap-[120px]">
      <BoardProvider meId={me.id} board>
        <BoardHero />
        <section
          aria-labelledby="highlight-title"
          className="flex flex-col gap-10"
        >
          <div className="page-gutter">
            <SectionHeading
              id="highlight-title"
              eyebrow={t("eyebrow")}
              title={t("highlight")}
            >
              <BoardFilterBar
                filters={filters}
                hashtags={hashtags.map((tag) => ({
                  id: tag.id,
                  label: `#${tag.name}`,
                }))}
                departments={departments.map((department) => ({
                  id: department.id,
                  label: department.code,
                }))}
                labels={{
                  hashtag: t("hashtag"),
                  department: t("department"),
                  hashtagValue: t
                    .raw("filterValue")
                    .replace("{label}", t("hashtag")),
                  departmentValue: t
                    .raw("filterValue")
                    .replace("{label}", t("department")),
                }}
              />
            </SectionHeading>
          </div>
          <HighlightCarousel
            key={filterKey}
            kudos={highlights}
            filters={filters}
          />
        </section>
        <section
          aria-labelledby="spotlight-title"
          className="page-gutter flex flex-col gap-10"
        >
          <SectionHeading
            id="spotlight-title"
            eyebrow={t("eyebrow")}
            title={t("spotlight")}
          />
          <div className="flex min-h-[240px] items-center justify-center rounded-[47px] border border-gold-line bg-panel px-6 py-10">
            <p className="text-4xl leading-[44px] font-bold">
              {t("total", { count: formatCount(total) })}
            </p>
          </div>
        </section>
        <section
          aria-labelledby="all-title"
          className="page-gutter flex flex-col gap-10"
        >
          <SectionHeading
            id="all-title"
            eyebrow={t("eyebrow")}
            title={t("all")}
          />
          <div className="grid gap-10 lg:grid-cols-[minmax(0,680px)_minmax(0,424px)] lg:justify-between">
            <KudoFeed
              key={`${filterKey}-${feed.kudos[0]?.id}`}
              initial={feed}
              filters={filters}
            />
            <BoardSidebar stats={stats} campaign={campaign} />
          </div>
        </section>
      </BoardProvider>
    </main>
  );
}
