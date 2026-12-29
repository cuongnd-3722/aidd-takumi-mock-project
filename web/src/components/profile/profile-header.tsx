import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { HeroBadge } from "@/components/kudos/board/person";
import { Avatar } from "@/components/ui/avatar";
import { BADGE_NAMES, BADGES, type Badge } from "@/lib/profile";
import type { ProfilePreview } from "@/server/kudos";

type ProfileHeaderProps = {
  profile: ProfilePreview;
  mine: boolean;
  badges: Badge[];
};

export async function ProfileHeader({
  profile,
  mine,
  badges,
}: ProfileHeaderProps) {
  const [t, board] = await Promise.all([
    getTranslations("kudos.profile"),
    getTranslations("kudos.board"),
  ]);
  const { heroTitle, starLevel } = profile.stats;
  const collection = mine
    ? t("collectionMine")
    : t("collectionOf", { name: profile.name });
  return (
    <header className="relative flex flex-col items-center gap-8 px-6 pt-40 text-center sm:pt-48">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[420px] sm:h-[512px]"
      >
        <Image
          src="/assets/home/keyvisual.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/10 to-ink" />
      </div>
      <span className="rounded-full border-4 border-white">
        <Avatar name={profile.name} src={profile.avatarUrl} size={192} />
      </span>
      <div className="flex max-w-full flex-col items-center gap-3">
        <h1 className="max-w-full text-[32px] leading-10 font-bold break-words text-gold sm:text-[40px] sm:leading-[48px]">
          {profile.name}
        </h1>
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[22px] leading-7 font-bold">
          {profile.departmentCode}
          {starLevel > 0 ? (
            <span title={board("starsHint")} className="text-gold">
              <span aria-hidden="true">{"★".repeat(starLevel)}</span>
              <span className="sr-only">
                {board("stars", { count: starLevel })}
              </span>
            </span>
          ) : null}
          {profile.departmentCode && heroTitle ? (
            <span aria-hidden="true" className="text-[#999]">
              •
            </span>
          ) : null}
          {heroTitle ? <HeroBadge title={heroTitle} /> : null}
        </p>
      </div>
      <ul
        aria-label={collection}
        className="flex max-w-full flex-wrap items-start justify-center gap-x-6 gap-y-4 sm:gap-x-8"
      >
        {BADGES.map((badge) =>
          badges.includes(badge) ? (
            <li key={badge} data-owned="true" className="flex w-16 flex-col items-center gap-2">
              <Image
                src={`/assets/kudos/badge-${badge}.webp`}
                alt=""
                width={64}
                height={64}
                className="size-16 rounded-full border-2 border-white"
              />
              <span className="text-[11px] leading-4 font-bold tracking-[0.5px]">
                {BADGE_NAMES[badge]}
              </span>
            </li>
          ) : (
            <li key={badge} className="flex w-16 flex-col items-center">
              <span
                aria-hidden="true"
                className="size-16 rounded-full border-2 border-white bg-[#2e2e2e]"
              />
              <span className="sr-only">
                {t("notOwned", { name: BADGE_NAMES[badge] })}
              </span>
            </li>
          ),
        )}
      </ul>
      <h2 className="max-w-full text-[22px] leading-7 font-bold break-words">
        {collection}
      </h2>
    </header>
  );
}
