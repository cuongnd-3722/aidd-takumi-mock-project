"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { PersonOption } from "@/app/(protected)/kudos/actions";
import { Icon } from "@/components/ui/icon";
import { useKudosUi } from "../kudos-ui-provider";
import { RecipientField } from "../recipient-field";

const PILL =
  "flex h-[72px] items-center gap-4 rounded-[68px] border border-gold-line bg-gold/10 px-6 text-base leading-6 font-bold tracking-[0.15px]";

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="10.500" cy="10.500" r="6.500" />
      <path d="M15.500 15.500L21 21" />
    </svg>
  );
}

export function BoardHero() {
  const t = useTranslations("kudos.board");
  const router = useRouter();
  const { openWriteKudo } = useKudosUi();
  const [picked, setPicked] = useState<PersonOption | null>(null);
  const searchLabel = "board-profile-search";

  return (
    <section className="relative z-20 -mb-10 flex min-h-[512px] flex-col justify-end pt-28 pb-8 sm:-mb-20">
      <div className="absolute inset-0 overflow-hidden">
        <Image
          src="/assets/home/keyvisual.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-right"
        />
        <div className="absolute inset-0 bg-linear-to-r from-ink via-ink/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-ink to-transparent" />
      </div>
      <div className="page-gutter relative flex flex-col gap-10">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl leading-8 font-bold text-gold sm:text-4xl sm:leading-[44px]">
            {t("tagline")}
          </h1>
          <Image
            src="/assets/shared/kudos-logo.svg"
            alt="KUDOS"
            width={534}
            height={100}
            className="h-auto w-[280px] sm:w-[534px]"
          />
        </div>
        <div className="flex flex-col gap-4 lg:flex-row lg:gap-8">
          <button
            type="button"
            onClick={() => openWriteKudo()}
            className={`${PILL} min-w-0 shrink-0 cursor-pointer lg:flex-[1.94] lg:shrink text-left hover:bg-gold/20 focus-visible:outline-2 focus-visible:outline-gold`}
          >
            <Icon src="/assets/home/icon-pen.svg" />
            <span className="truncate">{t("pill")}</span>
          </button>
          <div
            className={`${PILL} min-w-0 shrink-0 lg:flex-1 lg:shrink focus-within:outline-2 focus-within:outline-gold`}
          >
            <SearchIcon />
            <span id={searchLabel} className="sr-only">
              {t("profileSearch")}
            </span>
            <RecipientField
              value={picked}
              onChange={(person) => {
                setPicked(person);
                if (person) {
                  router.push(`/profile/${person.id}`);
                }
              }}
              invalid={false}
              required={false}
              plain
              labelledBy={searchLabel}
              placeholder={t("profileSearch")}
              emptyText={t("noPeople")}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
