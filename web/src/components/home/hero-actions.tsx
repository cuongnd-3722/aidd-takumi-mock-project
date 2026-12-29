"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { useComingSoon } from "@/hooks/use-coming-soon";

const BUTTON =
  "flex h-[60px] cursor-pointer items-center gap-2 rounded-lg px-6 text-[22px] leading-7 font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white";

export function HeroActions({ aboutAwards, aboutKudos }: { aboutAwards: string; aboutKudos: string }) {
  const { show } = useComingSoon();
  return (
    <div className="flex flex-wrap gap-4 sm:gap-10">
      <Link href="/awards" className={`${BUTTON} bg-gold text-ink hover:brightness-95`}>
        {aboutAwards}
        <Icon src="/assets/shared/icon-arrow-up-right.svg" />
      </Link>
      <button type="button" onClick={show} className={`${BUTTON} border border-gold-line bg-gold/10 hover:bg-gold/20`}>
        {aboutKudos}
        <Icon src="/assets/shared/icon-arrow-up-right.svg" />
      </button>
    </div>
  );
}
