import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BoardProvider } from "@/components/kudos/board/board-provider";
import { SectionHeading } from "@/components/kudos/section-heading";
import { StatsCard } from "@/components/kudos/stats-card";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileKudos } from "@/components/profile/profile-kudos";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { formatCount } from "@/lib/kudos-board";
import { parseProfileTab } from "@/lib/profile";
import {
  countProfileKudos,
  getActiveCampaign,
  getProfileKudos,
  getProfilePreview,
} from "@/server/kudos";
import { getBadges } from "@/server/rewards";
import { getCurrentProfile } from "@/server/session";

export const metadata: Metadata = { title: "Profile" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function MyProfilePage({ searchParams }: PageProps) {
  const tab = parseProfileTab((await searchParams).tab);
  const me = await getCurrentProfile();
  const [t, board, profile, kudos, sent, campaign, badges] = await Promise.all([
    getTranslations("kudos.profile"),
    getTranslations("kudos.board"),
    getProfilePreview(me.id),
    getProfileKudos(tab === "sent" ? { tab } : { tab, id: me.id }, null),
    countProfileKudos({ tab: "sent" }),
    getActiveCampaign(),
    getBadges(me.id),
  ]);
  if (!profile) {
    throw new Error("The signed-in profile could not be loaded");
  }
  return (
    <main id="main" className="flex flex-col gap-16 pb-24">
      <ProfileHeader profile={profile} mine badges={badges} />
      <BoardProvider meId={me.id}>
        <div className="page-gutter flex flex-col items-center gap-20 sm:gap-[120px]">
          <aside
            aria-label={board("stats.label")}
            className="w-full max-w-[680px]"
          >
            <StatsCard stats={profile.stats} campaign={campaign} />
          </aside>
          <section
            aria-labelledby="profile-kudos-title"
            className="flex w-full max-w-[680px] flex-col gap-10"
          >
            <SectionHeading
              id="profile-kudos-title"
              eyebrow={board("eyebrow")}
              title={t("title")}
            >
              <ProfileTabs
                active={tab}
                labels={{
                  received: t("received", {
                    count: formatCount(profile.stats.kudosReceived),
                  }),
                  sent: t("sent", { count: formatCount(sent) }),
                }}
              />
            </SectionHeading>
            <ProfileKudos
              key={tab}
              initial={kudos}
              tab={tab}
              profileId={me.id}
              emptyText={tab === "sent" ? t("emptySent") : undefined}
            />
          </section>
        </div>
      </BoardProvider>
    </main>
  );
}
