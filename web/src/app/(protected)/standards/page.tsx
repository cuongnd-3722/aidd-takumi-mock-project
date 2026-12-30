import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

export const metadata: Metadata = { title: "Community standards" };

export default async function StandardsPage() {
  const t = await getTranslations("standards");
  const violations = Object.values(
    t.raw("community.violations") as Record<string, string>,
  );
  const security = Object.values(
    t.raw("security.points") as Record<string, { term: string; text: string }>,
  );
  const heading =
    "text-2xl leading-8 font-bold text-gold sm:text-[32px] sm:leading-10";
  return (
    <main id="main" className="relative pt-40 pb-24 lg:pt-48">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[520px] overflow-hidden"
      >
        <Image
          src="/assets/home/keyvisual.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/20 to-ink" />
      </div>
      <div className="page-gutter">
        <article className="mx-auto flex max-w-[960px] flex-col gap-10 text-base leading-7 break-words">
          <header className="flex flex-col gap-6">
            <Image
              src="/assets/shared/root-further.png"
              alt="Root Further"
              width={226}
              height={100}
              className="h-auto w-[180px] sm:w-[226px]"
            />
            <h1 className="text-[32px] leading-10 font-bold sm:text-[45px] sm:leading-[52px]">
              {t("title")}
            </h1>
          </header>
          <section
            aria-labelledby="standards-community"
            className="flex flex-col gap-4"
          >
            <h2 id="standards-community" className={heading}>
              {t("community.title")}
            </h2>
            <p className="font-bold text-gold">{t("community.intro")}</p>
            <p>{t("community.rule")}</p>
            <ol className="flex list-decimal flex-col gap-2 pl-6">
              {violations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </section>
          <section
            aria-labelledby="standards-security"
            className="flex flex-col gap-4 border-t border-line pt-10"
          >
            <h2 id="standards-security" className={heading}>
              {t("security.title")}
            </h2>
            <p className="font-bold">{t("security.intro")}</p>
            <ul className="flex list-disc flex-col gap-2 pl-6">
              {security.map((item) => (
                <li key={item.term}>
                  <strong>{item.term}:</strong> {item.text}
                </li>
              ))}
            </ul>
            <p className="font-bold text-gold">{t("contact")}</p>
          </section>
        </article>
      </div>
    </main>
  );
}
