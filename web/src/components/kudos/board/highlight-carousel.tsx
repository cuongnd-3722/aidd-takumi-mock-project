"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { stepIndex, type BoardFilters } from "@/lib/kudos-board";
import type { BoardKudo } from "@/server/kudos";
import { useBoardFilters } from "./board-filters";
import { KudoCard } from "./kudo-card";

function Arrow({
  direction,
  size,
  ...rest
}: {
  direction: -1 | 1;
  size: number;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={`flex shrink-0 cursor-pointer items-center justify-center rounded text-white hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-30 ${rest.className ?? ""}`}
    >
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        aria-hidden="true"
      >
        <path d={direction < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
      </svg>
    </button>
  );
}

export function HighlightCarousel({
  kudos,
  filters,
}: {
  kudos: BoardKudo[];
  filters: BoardFilters;
}) {
  const t = useTranslations("kudos.board");
  const setFilter = useBoardFilters(filters);
  const [index, setIndex] = useState(0);
  const count = kudos.length;
  const current = stepIndex(index, 0, count);
  const move = (delta: number) => setIndex(stepIndex(current, delta, count));

  if (count === 0) {
    return (
      <p className="py-16 text-center text-base leading-6 font-bold tracking-[0.5px] text-[#999]">
        {t("empty")}
      </p>
    );
  }

  const arrows = (size: number, className: string) => ({
    previous: (
      <Arrow
        direction={-1}
        size={size}
        aria-label={t("previous")}
        disabled={current === 0}
        onClick={() => move(-1)}
        className={className}
      />
    ),
    next: (
      <Arrow
        direction={1}
        size={size}
        aria-label={t("next")}
        disabled={current === count - 1}
        onClick={() => move(1)}
        className={className}
      />
    ),
  });
  const side = arrows(
    48,
    "absolute top-1/2 z-10 hidden size-16 -translate-y-1/2 lg:flex",
  );
  const pager = arrows(28, "size-12");

  return (
    <div className="flex flex-col gap-10 [--card:min(528px,calc(100vw-48px))]">
      <div className="relative">
        <div className="-left-2 contents lg:[&>button:first-child]:left-0 lg:[&>button:last-child]:right-0">
          {side.previous}
          {side.next}
        </div>
        <div className="overflow-clip mask-[linear-gradient(to_right,transparent,black_18%,black_82%,transparent)] max-lg:mask-none">
          <ul
            className="flex items-stretch gap-6 transition-transform duration-300 motion-reduce:transition-none"
            style={{
              transform: `translateX(calc(50% - ${current} * (var(--card) + 24px) - var(--card) / 2))`,
            }}
          >
            {kudos.map((kudo, position) => (
              <li
                key={kudo.id}
                onFocusCapture={() => setIndex(position)}
                className={`w-(--card) shrink-0 transition-opacity ${position === current ? "" : "opacity-50"}`}
              >
                <KudoCard
                  kudo={kudo}
                  density="highlight"
                  active={position === current}
                  onPickHashtag={(id) => setFilter("hashtagId", id)}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex items-center justify-center gap-6">
        {pager.previous}
        <p
          aria-live="polite"
          className="text-[28px] leading-9 font-bold text-[#999]"
        >
          <span className="text-[32px] leading-10 text-gold">
            {current + 1}
          </span>
          /{count}
        </p>
        {pager.next}
      </div>
    </div>
  );
}
