import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Countdown } from "@/components/home/countdown";
import { HeroActions } from "@/components/home/hero-actions";
import { QuickActions } from "@/components/home/quick-actions";
import { KudosBlock } from "@/components/layout/kudos-block";
import { Icon } from "@/components/ui/icon";
import { requireSession } from "@/auth";
import { AWARDS } from "@/content/awards";
import { currentTimeMs } from "@/lib/countdown";

export default async function HomePage() {
  await requireSession();
  const t = await getTranslations("home");
  const story = "text-justify text-lg leading-7 font-bold sm:text-2xl sm:leading-8";

  return (
    <main id="main" data-testid="home-page" className="relative overflow-x-clip pb-24">
      <div className="absolute inset-x-0 top-0 h-[1480px]">
        <Image src="/assets/home/keyvisual.jpg" alt="" fill priority sizes="100vw" className="h-[1392px]! object-cover object-top" />
        <Image src="/assets/home/cover.png" alt="" fill sizes="100vw" className="object-fill" />
      </div>

      <section aria-label={t("keyVisualAlt")} className="page-gutter relative flex flex-col gap-10 pt-[184px]">
        <Image
          src="/assets/shared/root-further.png"
          alt={t("keyVisualAlt")}
          width={451}
          height={200}
          priority
          className="h-auto w-[280px] sm:w-[451px]"
        />
        <div className="flex flex-col gap-4">
          <Countdown
            targetIso={process.env.NEXT_PUBLIC_EVENT_START_AT}
            initialNowMs={currentTimeMs()}
            labels={{ comingSoon: t("comingSoon"), days: t("days"), hours: t("hours"), minutes: t("minutes") }}
          />
          <div className="flex flex-col gap-2">
            <dl className="flex flex-wrap gap-x-[60px] gap-y-2">
              <div className="flex items-baseline gap-1">
                <dt className="text-base leading-6 font-bold tracking-[0.15px]">{t("timeLabel")}</dt>
                <dd className="text-2xl leading-8 font-bold text-gold">{t("date")}</dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-base leading-6 font-bold tracking-[0.15px]">{t("venueLabel")}</dt>
                <dd className="text-2xl leading-8 font-bold text-gold">{t("venue")}</dd>
              </div>
            </dl>
            <p className="text-base leading-6 font-bold tracking-[0.5px]">{t("livestream")}</p>
          </div>
        </div>
        <HeroActions aboutAwards={t("aboutAwards")} aboutKudos={t("aboutKudos")} />
      </section>

      <section className="page-gutter relative mt-[100px]">
        <div className="mx-auto flex max-w-[1152px] flex-col gap-8">
          <Image
            src="/assets/shared/root-further.png"
            alt=""
            width={290}
            height={129}
            className="mx-auto h-auto w-[200px] sm:w-[290px]"
          />
          <div className={story}>
            <p>{t("rootFurther.p1")}</p>
            <p>{t("rootFurther.p2")}</p>
            <p>{t("rootFurther.p3")}</p>
          </div>
          <blockquote className="text-center font-bold">
            <p className="text-lg leading-7 sm:text-2xl sm:leading-8">{t("rootFurther.quote")}</p>
            <footer className="text-base leading-7 sm:text-xl sm:leading-8">{t("rootFurther.quoteSource")}</footer>
          </blockquote>
          <div className={story}>
            <p>{t("rootFurther.p4")}</p>
            <p>{t("rootFurther.p5")}</p>
          </div>
        </div>
      </section>

      <section aria-label={t("awardsTitle")} className="page-gutter relative mt-[102px]">
        <p className="text-2xl leading-8 font-bold">{t("awardsEyebrow")}</p>
        <hr className="mt-4 border-line" />
        <h2 className="mt-4 text-[40px] leading-[48px] font-bold tracking-[-0.25px] text-gold sm:text-[57px] sm:leading-[64px]">
          {t("awardsTitle")}
        </h2>
        <div className="mt-20 grid grid-cols-1 justify-items-center gap-x-8 gap-y-20 sm:grid-cols-2 lg:grid-cols-3 lg:justify-between">
          {AWARDS.map((award, index) => (
            <article
              key={award.slug}
              className={`flex w-full max-w-[336px] flex-col ${index % 3 === 1 ? "lg:justify-self-center" : index % 3 === 2 ? "lg:justify-self-end" : "lg:justify-self-start"}`}
            >
              <Image
                src={award.image}
                alt=""
                width={336}
                height={336}
                sizes="336px"
                className="aspect-square w-full rounded-3xl shadow-glow"
              />
              <h3 className="mt-6 text-2xl leading-8 text-gold">{t(`cards.${award.slug}.name`)}</h3>
              <p className="mt-1 line-clamp-3 text-base leading-6 tracking-[0.5px]">{t(`cards.${award.slug}.description`)}</p>
              <Link
                href={`/awards#${award.slug}`}
                className="mt-1 flex h-14 w-fit items-center gap-1 text-base leading-6 font-medium tracking-[0.15px] hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
              >
                {t("details")}
                <Icon src="/assets/shared/icon-arrow-up-right.svg" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <div className="page-gutter relative mt-[120px]">
        <KudosBlock className="max-w-[1120px]" />
      </div>

      <QuickActions
        labels={{ open: t("fab.open"), rules: t("fab.rules"), writeKudos: t("fab.writeKudos"), close: t("fab.close") }}
      />
    </main>
  );
}
