"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SidePanel } from "@/components/ui/modal";
import { CloseIcon } from "./icons";

const HEROES = ["new", "rising", "super", "legend"] as const;
const BADGES = [
  ["revival", "REVIVAL"],
  ["touch-of-light", "TOUCH OF LIGHT"],
  ["stay-gold", "STAY GOLD"],
  ["flow-to-horizon", "FLOW TO HORIZON"],
  ["beyond-the-boundary", "BEYOND THE BOUNDARY"],
  ["root-further", "ROOT FURTHER"],
] as const;

const HEADING = "text-[22px] leading-7 font-bold text-gold";
const TEXT = "text-base leading-6 font-bold tracking-[0.5px] text-justify";

export function RulesPanel({ open, onClose, onWrite }: { open: boolean; onClose(): void; onWrite(): void }) {
  const t = useTranslations("kudos.rules");
  return (
    <SidePanel open={open} onClose={onClose} title={t("title")} hideClose>
      <div className="flex flex-col gap-4">
        <h3 className={HEADING}>{t("heroHeading")}</h3>
        <p className={TEXT}>{t("heroIntro")}</p>
        <ul className="flex flex-col gap-4 sm:pl-5">
          {HEROES.map((hero) => (
            <li key={hero} className="flex flex-col gap-1">
              <p className="flex flex-wrap items-center gap-2 text-base leading-6 font-bold tracking-[0.5px]">
                <Image src={`/assets/kudos/hero-${hero}.webp`} alt={t(`hero.${hero}.name`)} width={126} height={22} />
                {t(`hero.${hero}.rule`)}
              </p>
              <p className="text-sm leading-5 font-bold tracking-[0.1px]">{t(`hero.${hero}.text`)}</p>
            </li>
          ))}
        </ul>
        <h3 className={`${HEADING} mt-2`}>{t("senderHeading")}</h3>
        <p className={TEXT}>{t("senderText")}</p>
        <ul className="grid grid-cols-3 gap-x-4 gap-y-4 px-2 py-4 sm:px-6">
          {BADGES.map(([file, name]) => (
            <li key={file} className="flex flex-col items-center gap-2 text-center">
              <Image src={`/assets/kudos/badge-${file}.webp`} alt="" width={64} height={64} className="rounded-full" />
              <span className="max-w-20 text-[11px] leading-4 font-bold tracking-[0.5px]">{name}</span>
            </li>
          ))}
        </ul>
        <p className={TEXT}>{t("collectText")}</p>
        <h3 className="mt-2 text-2xl leading-8 font-bold text-gold">{t("nationalHeading")}</h3>
        <p className={TEXT}>{t("nationalText")}</p>
        <div className="mt-6 flex gap-4">
          <Button variant="outline" className="text-white" onClick={onClose}>
            <CloseIcon />
            {t("close")}
          </Button>
          <Button className="min-w-0 flex-1" onClick={onWrite}>
            <Icon src="/assets/home/icon-pen.svg" />
            {t("write")}
          </Button>
        </div>
      </div>
    </SidePanel>
  );
}
