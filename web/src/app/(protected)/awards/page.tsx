import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { AwardNav } from "@/components/awards/award-nav";
import { KudosBlock } from "@/components/layout/kudos-block";
import { Icon } from "@/components/ui/icon";
import { requireSession } from "@/auth";
import { AWARDS } from "@/content/awards";

const LABEL = "text-2xl leading-8 font-bold text-gold";
const AMOUNT = "text-4xl leading-[44px] font-bold";
const NOTE = "text-sm leading-5 font-bold tracking-[0.1px]";

export default async function AwardsPage() {
  await requireSession();
  const t = await getTranslations("awards");

  const prize = (slug: string, key: "value1" | "value2") => (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Icon src="/assets/awards/icon-license.svg" />
        <p className={LABEL}>{t("valueLabel")}</p>
      </div>
      <p data-testid="award-value" className={AMOUNT}>
        {t(`items.${slug}.${key}Amount`)}
      </p>
      {t.has(`items.${slug}.${key}Note`) ? <p className={NOTE}>{t(`items.${slug}.${key}Note`)}</p> : null}
    </div>
  );

  return (
    <main id="main" data-testid="awards-page" className="relative overflow-x-clip pb-24">
      <div className="absolute inset-x-0 top-0 h-[627px]">
        <Image src="/assets/awards/keyvisual.jpg" alt={t("keyVisualAlt")} fill priority sizes="100vw" className="top-20! h-[547px]! object-cover" />
        <Image src="/assets/awards/cover.png" alt="" fill sizes="100vw" className="object-fill" />
      </div>

      <div className="page-gutter relative pt-[184px]">
        <Image
          src="/assets/shared/root-further.png"
          alt=""
          width={338}
          height={150}
          priority
          className="h-auto w-[220px] sm:w-[338px]"
        />
        <div className="mt-[120px] text-center">
          <p className="text-2xl leading-8 font-bold">{t("eyebrow")}</p>
          <hr className="mt-4 border-line" />
          <h1 className="mt-4 text-[32px] leading-10 font-bold tracking-[-0.25px] text-gold sm:text-[57px] sm:leading-[64px]">
            {t("title")}
          </h1>
        </div>

        <div className="mt-[120px] flex flex-col gap-10 lg:flex-row lg:justify-between">
          <aside className="sticky top-32 z-20 -mx-6 self-start bg-ink/95 px-6 max-lg:w-screen lg:top-[104px] lg:mx-0 lg:w-[178px] lg:shrink-0 lg:bg-transparent lg:px-0">
            <AwardNav
              label={t("categoryNav")}
              items={AWARDS.map((award) => ({ slug: award.slug, label: t(`items.${award.slug}.navLabel`) }))}
            />
          </aside>

          <div className="flex w-full max-w-[853px] flex-col gap-20">
            {AWARDS.map((award, index) => (
              <section
                key={award.slug}
                id={award.slug}
                className={`flex scroll-mt-48 flex-col gap-10 border-b border-line pb-20 lg:scroll-mt-[104px] lg:items-start ${index % 2 === 0 ? "lg:flex-row" : "lg:flex-row-reverse"}`}
              >
                <Image
                  src={award.image}
                  alt=""
                  width={336}
                  height={336}
                  sizes="336px"
                  className="aspect-square w-full max-w-[336px] shrink-0 rounded-3xl shadow-glow"
                />
                <div className="flex w-full flex-col gap-8 lg:max-w-[480px]">
                  <div className="flex flex-col gap-6">
                    <div className="flex items-center gap-4">
                      <Icon src="/assets/awards/icon-target.svg" />
                      <h2 className={LABEL}>{t(`items.${award.slug}.name`)}</h2>
                    </div>
                    <p className="text-base leading-6 font-bold tracking-[0.5px] whitespace-pre-line sm:text-justify">
                      {t(`items.${award.slug}.description`)}
                    </p>
                  </div>
                  <hr className="border-line" />
                  <div className="flex flex-wrap items-center gap-4">
                    <Icon src="/assets/awards/icon-diamond.svg" />
                    <p className={LABEL}>{t("quantityLabel")}</p>
                    <p className="flex items-center gap-2">
                      <span data-testid="award-quantity" className={AMOUNT}>
                        {t(`items.${award.slug}.quantity`)}
                      </span>
                      <span data-testid="award-unit" className={`${NOTE} w-[60px]`}>
                        {t(`items.${award.slug}.unit`)}
                      </span>
                    </p>
                  </div>
                  <hr className="border-line" />
                  {prize(award.slug, "value1")}
                  {award.valueCount === 2 ? (
                    <>
                      <div className="flex items-center gap-2">
                        <p className={`${NOTE} text-line`}>{t("or")}</p>
                        <hr className="flex-1 border-line" />
                      </div>
                      {prize(award.slug, "value2")}
                    </>
                  ) : null}
                </div>
              </section>
            ))}
          </div>
        </div>

        <KudosBlock className="mt-[120px] max-w-[1152px]" />
      </div>
    </main>
  );
}
