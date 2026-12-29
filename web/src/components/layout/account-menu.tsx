"use client";

import { useTranslations } from "next-intl";
import { useCallback, useRef, useState } from "react";
import { logout } from "@/app/login/actions";
import { Icon } from "@/components/ui/icon";
import { useComingSoon } from "@/hooks/use-coming-soon";
import { useDismiss } from "@/hooks/use-dismiss";

const ITEM =
  "flex h-14 w-full cursor-pointer items-center justify-between gap-1 rounded px-4 text-base leading-6 font-bold tracking-[0.15px] hover:bg-gold/10 hover:text-glow focus-visible:outline-2 focus-visible:outline-gold";

export function AccountMenu() {
  const t = useTranslations("common");
  const { show } = useComingSoon();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={t("a11y.accountMenu")}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex size-10 cursor-pointer items-center justify-center rounded border border-gold-line hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold"
      >
        <Icon src="/assets/shared/icon-user.svg" />
      </button>
      {open ? (
        <div
          role="menu"
          aria-label={t("a11y.accountMenu")}
          className="absolute top-full right-0 z-50 mt-2 flex min-w-[133px] flex-col rounded-lg border border-gold-line bg-panel p-1.5"
        >
          <button
            type="button"
            role="menuitem"
            className={ITEM}
            onClick={() => {
              setOpen(false);
              show();
            }}
          >
            {t("account.profile")}
            <Icon src="/assets/shared/icon-user.svg" />
          </button>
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
