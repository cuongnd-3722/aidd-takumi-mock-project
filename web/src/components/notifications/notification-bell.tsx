"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useRef, useState } from "react";
import { loadNoticesAction } from "@/app/(protected)/notifications/actions";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { useDismiss } from "@/hooks/use-dismiss";
import { badgeText, type Notice } from "@/lib/notifications";
import { NoticeList } from "./notice-list";
import { useNotices } from "./notices-provider";

type Latest = { status: "loading" | "ready" | "failed"; items: Notice[] };

export function NotificationBell() {
  const t = useTranslations("kudos.notifications");
  const { unread } = useNotices();
  const [open, setOpen] = useState(false);
  const [latest, setLatest] = useState<Latest>({
    status: "loading",
    items: [],
  });
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const count = badgeText(unread);

  const close = useCallback(() => {
    if (container.current?.contains(document.activeElement)) {
      trigger.current?.focus();
    }
    setOpen(false);
  }, []);
  useDismiss(container, open, close);

  const toggle = () => {
    if (open) {
      close();
      return;
    }
    setOpen(true);
    setLatest({ status: "loading", items: [] });
    loadNoticesAction(null).then(
      (page) => setLatest({ status: "ready", items: page.items }),
      () => setLatest({ status: "failed", items: [] }),
    );
  };

  return (
    <div
      ref={container}
      className="lg:relative"
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={count ? t("bellUnread", { count: unread }) : t("title")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className="relative flex size-10 cursor-pointer items-center justify-center rounded hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold"
      >
        <Icon src="/assets/shared/icon-bell.svg" />
        {count ? (
          <span
            data-testid="bell-count"
            aria-hidden="true"
            className="absolute top-0.5 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] leading-none font-bold"
          >
            {count}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          role="dialog"
          aria-label={t("title")}
          className="fixed top-[8.5rem] right-2 z-50 flex max-h-[calc(100dvh-9.5rem)] w-[min(528px,calc(100vw-1rem))] flex-col rounded-2xl border border-line bg-panel p-4 shadow-2xl lg:absolute lg:top-[calc(100%+1.75rem)] lg:-right-10 lg:max-h-[min(calc(100dvh-7rem),66rem)]"
        >
          <div className="flex items-center justify-between gap-4 pb-4">
            <h2 className="text-2xl leading-8 font-bold">{t("title")}</h2>
            <Link
              href="/notifications"
              onClick={close}
              className="rounded px-2 py-1 text-base leading-6 font-bold tracking-[0.15px] hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold"
            >
              {t("viewAll")}
            </Link>
          </div>
          <div
            className="min-h-0 overflow-y-auto"
            aria-busy={latest.status === "loading"}
          >
            {latest.status === "loading" ? (
              <EmptyState>{t("loading")}</EmptyState>
            ) : null}
            {latest.status === "failed" ? (
              <EmptyState>{t("failed")}</EmptyState>
            ) : null}
            {latest.status === "ready" && latest.items.length === 0 ? (
              <EmptyState>{t("empty")}</EmptyState>
            ) : null}
            {latest.items.length > 0 ? (
              <NoticeList items={latest.items} onLeave={close} />
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
