"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { useDismiss } from "@/hooks/use-dismiss";
import { setLocale } from "@/i18n/locale";
import { LOCALES, type Locale } from "@/lib/locale";

const FLAGS: Record<Locale, string> = {
  vi: "/assets/shared/flag-vn.svg",
  en: "/assets/shared/flag-en.svg",
};

export function LanguageSwitcher() {
  const t = useTranslations("common");
  const current = useLocale() as Locale;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const choose = (locale: Locale) => {
    setOpen(false);
    if (locale === current) {
      return;
    }
    startTransition(async () => {
      await setLocale(locale);
      router.refresh();
    });
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={t("a11y.languageMenu")}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex h-14 cursor-pointer items-center gap-0.5 rounded px-4 text-base leading-6 font-bold tracking-[0.15px] hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold"
      >
        <Image src={FLAGS[current]} alt="" width={24} height={24} />
        <span className="ml-1">{t(`language.${current}`)}</span>
        <Icon src="/assets/shared/icon-chevron-down.svg" />
      </button>
      {open ? (
        <ul
          role="menu"
          aria-label={t("a11y.languageMenu")}
          className="absolute top-full right-0 z-50 mt-2 flex flex-col rounded-lg border border-gold-line bg-panel p-1.5"
        >
          {LOCALES.map((locale) => (
            <li key={locale} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={locale === current}
                onClick={() => choose(locale)}
                className={`flex h-14 w-[108px] cursor-pointer items-center justify-center gap-1 rounded-sm text-base leading-6 font-bold tracking-[0.15px] hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold ${locale === current ? "bg-gold/20" : ""}`}
              >
                <Image src={FLAGS[locale]} alt="" width={24} height={24} />
                {t(`language.${locale}`)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
