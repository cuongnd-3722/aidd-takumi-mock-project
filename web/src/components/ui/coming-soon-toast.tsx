"use client";

import { useTranslations } from "next-intl";
import { useComingSoon } from "@/hooks/use-coming-soon";

export function ComingSoonToast() {
  const t = useTranslations("common");
  const { visible } = useComingSoon();
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center px-6">
      {visible ? (
        <p className="rounded-lg border border-gold-line bg-panel px-6 py-4 text-base leading-6 font-bold tracking-[0.15px] text-gold shadow-glow">
          {t("comingSoon")}
        </p>
      ) : null}
    </div>
  );
}
