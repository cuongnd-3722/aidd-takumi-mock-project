"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { logout } from "@/app/login/actions";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { useMenu } from "@/hooks/use-menu";

const ITEM =
  "flex h-14 w-full cursor-pointer items-center justify-between gap-1 rounded px-4 text-base leading-6 font-bold tracking-[0.15px] hover:bg-gold/10 hover:text-glow focus-visible:outline-2 focus-visible:outline-gold";

export type Account = { name: string; avatarUrl: string | null; isAdmin: boolean };

export function AccountMenu({ account }: { account: Account }) {
  const t = useTranslations("common");
  const { open, toggle, close, containerRef, triggerRef, onMenuKeyDown } = useMenu();

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={t("a11y.accountMenu")}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className="flex size-10 cursor-pointer items-center justify-center rounded border border-gold-line hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold"
      >
        <Icon src="/assets/shared/icon-user.svg" />
      </button>
      {open ? (
        <div
          role="menu"
          aria-label={t("a11y.accountMenu")}
          onKeyDown={onMenuKeyDown}
          className="absolute top-full right-0 z-50 mt-2 flex min-w-[133px] flex-col rounded-lg border border-gold-line bg-panel p-1.5"
        >
          <p className="flex max-w-64 items-center gap-3 border-b border-line px-4 py-3 text-base leading-6 font-bold tracking-[0.15px] text-gold">
            <Avatar name={account.name} src={account.avatarUrl} size={32} />
            <span className="truncate">{account.name}</span>
          </p>
          <Link href="/profile" role="menuitem" className={ITEM} onClick={close}>
            {t("account.profile")}
            <Icon src="/assets/shared/icon-user.svg" />
          </Link>
          {account.isAdmin ? (
            <Link href="/admin" role="menuitem" className={ITEM} onClick={close}>
              {t("account.dashboard")}
              <Icon src="/assets/shared/icon-chevron-right.svg" />
            </Link>
          ) : null}
          <form action={logout}>
            <button type="submit" role="menuitem" className={ITEM}>
              {t("account.logout")}
              <Icon src="/assets/shared/icon-chevron-right.svg" />
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
