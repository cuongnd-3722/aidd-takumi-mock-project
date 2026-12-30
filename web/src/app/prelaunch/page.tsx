import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { logout } from "@/app/login/actions";
import { PrelaunchCountdown } from "@/components/home/prelaunch-countdown";
import { currentTimeMs } from "@/lib/countdown";
import { getOpensAt } from "@/server/content";

export const metadata: Metadata = { title: "Sun* Annual Awards 2025" };

export default async function PrelaunchPage() {
  const opensAt = await getOpensAt();
  if (!opensAt) {
    redirect("/");
  }
  const [t, common] = await Promise.all([
    getTranslations("home"),
    getTranslations("common"),
  ]);
  return (
    <main
      id="main"
      className="relative flex min-h-dvh flex-1 items-center justify-center overflow-hidden px-4 pt-16 pb-[18dvh]"
    >
      <Image
        src="/assets/home/keyvisual.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/60 to-ink/20"
      />
      <PrelaunchCountdown
        targetIso={opensAt}
        initialNowMs={currentTimeMs()}
        labels={{
          comingSoon: t("prelaunch"),
          days: t("days"),
          hours: t("hours"),
          minutes: t("minutes"),
        }}
      >
        <form action={logout}>
          <button
            type="submit"
            className="cursor-pointer rounded px-4 py-2 text-base leading-6 font-bold text-white/80 underline hover:text-white focus-visible:outline-2 focus-visible:outline-gold"
          >
            {common("account.logout")}
          </button>
        </form>
      </PrelaunchCountdown>
    </main>
  );
}
