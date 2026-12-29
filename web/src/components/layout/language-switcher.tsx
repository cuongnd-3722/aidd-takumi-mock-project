"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { useMenu } from "@/hooks/use-menu";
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
  const { open, toggle, close, containerRef, triggerRef, onMenuKeyDown } = useMenu();
  const [, startTransition] = useTransition();

  const choose = (locale: Locale) => {
    close();
    if (locale === current) {
      return;
    }
    startTransition(async () => {
      await setLocale(locale);
      router.refresh();
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${t("a11y.languageMenu")}: ${t(`language.${current}`)}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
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
          onKeyDown={onMenuKeyDown}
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
