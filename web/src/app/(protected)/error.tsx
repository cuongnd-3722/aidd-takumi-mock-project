"use client";

import { useTranslations } from "next-intl";

export default function ProtectedError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("common");
  return (
    <main id="main" className="page-gutter flex min-h-[60vh] flex-col items-start justify-center gap-6 pt-32">
      <p role="alert" className="text-2xl leading-8 font-bold">
        {t("loadError")}
      </p>
      <button
        type="button"
        onClick={reset}
        className="h-14 cursor-pointer rounded-lg bg-gold px-6 text-base font-bold text-ink hover:brightness-95 focus-visible:outline-2 focus-visible:outline-white"
      >
        {t("retry")}
      </button>
    </main>
  );
}
