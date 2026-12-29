"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { loadFeedPageAction } from "@/app/(protected)/kudos/actions";
import type { BoardFilters } from "@/lib/kudos-board";
import type { FeedPage } from "@/server/kudos";
import { useBoardFilters } from "./board-filters";
import { KudoCard } from "./kudo-card";

export function KudoFeed({
  initial,
  filters,
}: {
  initial: FeedPage;
  filters: BoardFilters;
}) {
  const t = useTranslations("kudos.board");
  const setFilter = useBoardFilters(filters);
  const [feed, setFeed] = useState(initial);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const sentinel = useRef<HTMLDivElement>(null);
  const loading = useRef(false);

  const loadMore = () => {
    if (loading.current || !feed.nextCursor) {
      return;
    }
    loading.current = true;
    setState("loading");
    loadFeedPageAction(filters, feed.nextCursor).then(
      (page) => {
        loading.current = false;
        setState("idle");
        setFeed((current) => {
          const known = new Set(current.kudos.map((kudo) => kudo.id));
          return {
            kudos: [
              ...current.kudos,
              ...page.kudos.filter((kudo) => !known.has(kudo.id)),
            ],
            nextCursor: page.nextCursor,
          };
        });
      },
      () => {
        loading.current = false;
        setState("failed");
      },
    );
  };

  const latest = useRef(loadMore);
  useEffect(() => {
    latest.current = loadMore;
  });

  useEffect(() => {
    const node = sentinel.current;
    if (!node) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          latest.current();
        }
      },
      { rootMargin: "600px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [feed.nextCursor, state]);

  if (feed.kudos.length === 0) {
    return (
      <p className="py-16 text-center text-base leading-6 font-bold tracking-[0.5px] text-[#999]">
        {t("empty")}
      </p>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {feed.kudos.map((kudo) => (
        <KudoCard
          key={kudo.id}
          kudo={kudo}
          density="feed"
          onPickHashtag={(id) => setFilter("hashtagId", id)}
        />
      ))}
      {feed.nextCursor && state !== "failed" ? (
        <div
          ref={sentinel}
          role="status"
          className="py-4 text-center text-base font-bold text-[#999]"
        >
          {state === "loading" ? t("loading") : ""}
        </div>
      ) : null}
      {state === "failed" ? (
        <p
          role="alert"
          className="flex items-center justify-center gap-4 py-4 text-base font-bold text-[#999]"
        >
          {t("loadFailed")}
          <button
            type="button"
            onClick={loadMore}
            className="cursor-pointer rounded text-gold underline focus-visible:outline-2 focus-visible:outline-gold"
          >
            {t("retry")}
          </button>
        </p>
      ) : null}
    </div>
  );
}
