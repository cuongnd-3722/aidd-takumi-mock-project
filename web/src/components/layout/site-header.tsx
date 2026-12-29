"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import { useComingSoon } from "@/hooks/use-coming-soon";
import { AccountMenu, type Account } from "./account-menu";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";

const NAV_ITEM =
  "flex h-14 cursor-pointer items-center border-b px-4 text-base leading-6 font-bold tracking-[0.15px] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-gold";
const NAV_IDLE = "rounded border-transparent hover:bg-gold/10";
const NAV_ACTIVE = "border-gold text-gold text-glow";

type SiteHeaderProps = { variant: "login" } | { variant: "app"; account: Account };

export function SiteHeader(props: SiteHeaderProps) {
  const { variant } = props;
  const t = useTranslations("common");
  const pathname = usePathname();
  const { show } = useComingSoon();
  const isApp = variant === "app";
  const links = [
    { href: "/", label: t("nav.about") },
    { href: "/awards", label: t("nav.awards") },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-20 bg-[#101417cc] backdrop-blur-sm">
      <div className="page-gutter flex h-full items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-6 lg:gap-16">
          {isApp ? (
            <Link href="/" className="shrink-0 focus-visible:outline-2 focus-visible:outline-gold">
              <Logo alt={t("a11y.logo")} width={52} height={48} />
            </Link>
          ) : (
            <Logo alt={t("a11y.logo")} width={52} height={48} />
          )}
          {isApp ? (
            <nav aria-label={t("a11y.mainNav")} className="hidden items-center gap-6 lg:flex">
              {links.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`${NAV_ITEM} ${active ? NAV_ACTIVE : NAV_IDLE}`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <button type="button" onClick={show} className={`${NAV_ITEM} ${NAV_IDLE}`}>
                {t("nav.kudos")}
              </button>
            </nav>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          {isApp ? (
            <button
              type="button"
              aria-label={t("a11y.notifications")}
              onClick={show}
              className="relative flex size-10 cursor-pointer items-center justify-center rounded hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold"
            >
              <Icon src="/assets/shared/icon-bell.svg" />
              <span className="absolute top-[9px] right-[9px] size-2 rounded-full bg-danger" />
            </button>
          ) : null}
          <LanguageSwitcher />
          {props.variant === "app" ? <AccountMenu account={props.account} /> : null}
        </div>
      </div>
      {isApp ? (
        <nav aria-label={t("a11y.mainNav")} className="flex h-12 items-center justify-between overflow-x-auto bg-[#101417] px-3 sm:justify-center sm:gap-6 lg:hidden">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-12 items-center border-b px-1.5 text-[13px] leading-5 font-bold whitespace-nowrap ${active ? NAV_ACTIVE : "border-transparent"}`}
              >
                {link.label}
              </Link>
            );
          })}
          <button type="button" onClick={show} className="flex h-12 cursor-pointer items-center px-1.5 text-[13px] leading-5 font-bold whitespace-nowrap">
            {t("nav.kudos")}
          </button>
        </nav>
      ) : null}
    </header>
  );
}
