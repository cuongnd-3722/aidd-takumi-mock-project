"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { loadNoticesAction } from "@/app/(protected)/notifications/actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/hooks/use-toast";
import type { NoticePage } from "@/lib/notifications";
import { NoticeList } from "./notice-list";
import { useNotices } from "./notices-provider";

export function NoticeBoard({ initial }: { initial: NoticePage }) {
  const t = useTranslations("kudos.notifications");
  const toast = useToast();
  const { readAll } = useNotices();
  const [page, setPage] = useState(initial);
  const [loading, setLoading] = useState(false);

  const more = () => {
    if (loading || page.cursor === null) {
      return;
    }
    setLoading(true);
    loadNoticesAction(page.cursor)
      .then(
        (next) =>
          setPage((current) => ({
            items: [
              ...current.items,
              ...next.items.filter(
                (item) => !current.items.some((known) => known.id === item.id),
              ),
            ],
            cursor: next.cursor,
          })),
        () => toast.show(t("failed")),
      )
      .finally(() => setLoading(false));
  };

  const markAll = () => {
    readAll(page.items[0]?.id ?? 0).then((done) => {
      if (!done) {
        toast.show(t("failed"));
      }
    });
  };

  return (
    <section
      aria-labelledby="notices-title"
      className="mx-auto flex w-full max-w-[680px] flex-col rounded-2xl bg-panel p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <h1 id="notices-title" className="text-2xl leading-8 font-bold">
          {t("title")}
        </h1>
        {page.items.length > 0 ? (
          <button
            type="button"
            onClick={markAll}
            className="flex cursor-pointer items-center gap-2 rounded px-3 py-2 text-base leading-6 font-bold tracking-[0.15px] hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 7h16M4 12h16M4 17h10" />
            </svg>
            {t("markAll")}
          </button>
        ) : null}
      </div>
      {page.items.length === 0 ? (
        <EmptyState>{t("empty")}</EmptyState>
      ) : (
        <NoticeList items={page.items} />
      )}
      {page.cursor === null ? null : (
        <Button
          variant="outline"
          onClick={more}
          aria-disabled={loading}
          className="mx-auto mt-6"
        >
          {loading ? t("loading") : t("more")}
        </Button>
      )}
    </section>
  );
}
