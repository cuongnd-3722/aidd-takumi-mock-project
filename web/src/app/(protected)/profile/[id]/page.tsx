import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BoardProvider } from "@/components/kudos/board/board-provider";
import { SectionHeading } from "@/components/kudos/section-heading";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileKudos } from "@/components/profile/profile-kudos";
import { SendToButton } from "@/components/profile/send-to-button";
import { formatCount } from "@/lib/kudos-board";
import { getProfileKudos, getProfilePreview } from "@/server/kudos";
import { getBadges } from "@/server/rewards";
import { getCurrentProfile } from "@/server/session";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const me = await getCurrentProfile();
  if (id === me.id) {
    redirect("/profile");
  }
  const profile = await getProfilePreview(id);
  if (!profile) {
    notFound();
  }
  const [t, board, kudos, badges] = await Promise.all([
    getTranslations("kudos.profile"),
    getTranslations("kudos.board"),
    getProfileKudos({ tab: "received", id: profile.id }, null),
    getBadges(profile.id),
  ]);
  return (
    <main id="main" className="flex flex-col gap-10 pb-24">
      <ProfileHeader profile={profile} mine={false} badges={badges} />
      <BoardProvider meId={me.id}>
        <div className="page-gutter flex flex-col items-center gap-20 sm:gap-[120px]">
          <div className="w-full max-w-[680px]">
            <SendToButton
              label={t("sendTo", { name: profile.name })}
              person={{
                id: profile.id,
                name: profile.name,
                avatarUrl: profile.avatarUrl,
                departmentCode: profile.departmentCode,
              }}
            />
          </div>
          <section
            aria-labelledby="profile-kudos-title"
            className="flex w-full max-w-[680px] flex-col gap-10"
          >
            <SectionHeading
              id="profile-kudos-title"
              eyebrow={board("eyebrow")}
              title={t("title")}
            >
              <p className="text-2xl leading-8 font-bold">
                {t("receivedTotal", {
                  count: formatCount(profile.stats.kudosReceived),
                })}
              </p>
            </SectionHeading>
            <ProfileKudos
              initial={kudos}
              tab="received"
              profileId={profile.id}
            />
          </section>
        </div>
      </BoardProvider>
    </main>
  );
}
