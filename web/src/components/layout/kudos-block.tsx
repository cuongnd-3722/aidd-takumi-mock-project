"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import { useComingSoon } from "@/hooks/use-coming-soon";

export function KudosBlock({ className = "" }: { className?: string }) {
  const t = useTranslations("kudos");
  const { show } = useComingSoon();

  return (
    <section
      aria-label={t("title")}
      className={`relative mx-auto flex min-h-[500px] w-full flex-col justify-center gap-10 overflow-hidden rounded-2xl bg-[#0f0f0f] px-6 py-[46px] sm:px-[66px] lg:flex-row lg:items-center lg:justify-between ${className}`}
    >
      <Image src="/assets/shared/kudos-background.svg" alt="" fill className="object-cover" />
      <div className="relative flex max-w-[470px] flex-col">
        <p className="text-2xl leading-8 font-bold">{t("label")}</p>
        <h2 className="mt-4 text-[40px] leading-[48px] font-bold tracking-[-0.25px] text-gold sm:text-[57px] sm:leading-[64px]">
          {t("title")}
        </h2>
        <p className="mt-4 text-justify text-base leading-6 font-bold tracking-[0.5px]">
          <span className="block">{t("highlight")}</span>
          {t("description")}
        </p>
        <button
          type="button"
          onClick={show}
          className="mt-8 flex h-14 w-fit cursor-pointer items-center gap-2 rounded bg-gold px-4 text-base leading-6 font-bold tracking-[0.15px] text-ink hover:brightness-95 focus-visible:outline-2 focus-visible:outline-white"
        >
          {t("details")}
          <Icon src="/assets/shared/icon-arrow-up-right.svg" />
        </button>
      </div>
      <Image
        src="/assets/shared/kudos-logo.svg"
        alt={t("wordmark")}
        width={385}
        height={72}
        className="relative h-auto w-[240px] shrink-0 lg:mr-[10px] lg:w-[33.4%] lg:max-w-[385px]"
      />
    </section>
  );
}
