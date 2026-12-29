"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { mergeFeed } from "@/lib/kudos-board";
import type { FeedPage } from "@/server/kudos";
import { useKudosUi } from "../kudos-ui-provider";
import { KudoCard } from "./kudo-card";

type KudoListProps = {
  initial: FeedPage;
  load(cursor: string): Promise<FeedPage>;
  onPickHashtag(id: number): void;
  editable?: boolean;
  emptyText?: string;
};

export function KudoList({
  initial,
  load,
  onPickHashtag,
  editable = false,
  emptyText,
}: KudoListProps) {
  const t = useTranslations("kudos.board");
  const { patches } = useKudosUi();
  const [feed, setFeed] = useState(initial);
  const [seenInitial, setSeenInitial] = useState(initial);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const sentinel = useRef<HTMLDivElement>(null);
  const loading = useRef<FeedPage | null>(null);

  if (initial !== seenInitial) {
    setSeenInitial(initial);
    setFeed(mergeFeed(feed, initial));
    setState("idle");
  }

  const loadMore = () => {
    const shown = feed;
    if (loading.current === shown || !shown.nextCursor) {
      return;
    }
    loading.current = shown;
    setState("loading");
    const settle = (next: "idle" | "failed") => {
      if (loading.current === shown) {
        loading.current = null;
        setState(next);
      }
    };
    load(shown.nextCursor).then(
      (page) => {
        settle("idle");
        setFeed((current) => {
          if (current !== shown) {
            return current;
          }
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
      () => settle("failed"),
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
  }, [feed, state]);

  if (feed.kudos.length === 0) {
    return (
      <p className="py-16 text-center text-base leading-6 font-bold tracking-[0.5px] text-[#999]">
        {emptyText ?? t("empty")}
      </p>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {feed.kudos.map((kudo) => (
        <KudoCard
          key={kudo.id}
          kudo={patches[kudo.id] ?? kudo}
          density="feed"
          editable={editable}
          onPickHashtag={onPickHashtag}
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
