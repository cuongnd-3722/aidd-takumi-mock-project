"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useComingSoon } from "@/hooks/use-coming-soon";
import { Logo } from "./logo";

const ITEM =
  "flex h-14 cursor-pointer items-center rounded px-4 text-base leading-6 font-bold tracking-[0.15px] whitespace-nowrap hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold";

export function SiteFooter({ variant }: { variant: "login" | "app" }) {
  const t = useTranslations("common");
  const pathname = usePathname();
  const { show } = useComingSoon();
  const copyright = (
    <p className="font-alt text-base leading-6 font-bold">{t("copyright")}</p>
  );

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return (
      <footer className="flex min-h-[91px] items-center justify-center bg-[#999] px-6 py-8 text-center text-ink">
        {copyright}
      </footer>
    );
  }

  if (variant === "login") {
    return (
      <footer className="relative z-10 flex min-h-[91px] items-center justify-center border-t border-line px-6 py-8 text-center">
        {copyright}
      </footer>
    );
  }

  const links = [
    { href: "/", label: t("nav.about") },
    { href: "/awards", label: t("nav.awards") },
    { href: "/kudos", label: t("nav.kudos") },
  ];

  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-[1512px] flex-col items-center gap-6 px-6 py-10 xl:flex-row xl:justify-between xl:px-[90px]">
        <div className="flex flex-col items-center gap-6 xl:flex-row xl:gap-20">
          <Logo alt="" width={69} height={64} />
          <nav
            aria-label={t("a11y.footerNav")}
            className="flex flex-wrap items-center justify-center gap-x-12 gap-y-2"
          >
            {links.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`${ITEM} ${active ? "bg-gold/10 text-glow" : ""}`}
                >
                  {link.label}
                </Link>
              );
            })}
            <button type="button" onClick={show} className={ITEM}>
              {t("nav.standards")}
            </button>
          </nav>
        </div>
        {copyright}
      </div>
    </footer>
  );
}
