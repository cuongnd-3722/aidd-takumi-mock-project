"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import type { BoardKudo } from "@/server/kudos";
import { useBoard } from "./board-provider";
import {
  CopyLinkButton,
  FOOT_BUTTON,
  Hashtags,
  HeartButton,
  People,
  Thumbnails,
} from "./kudo-parts";

type KudoCardProps = {
  kudo: BoardKudo;
  density: "highlight" | "feed";
  active?: boolean;
  onPickHashtag(id: number): void;
};

export function KudoCard({
  kudo,
  density,
  active,
  onPickHashtag,
}: KudoCardProps) {
  const t = useTranslations("kudos.board");
  const { openKudo } = useBoard();
  const highlight = density === "highlight";
  return (
    <article
      aria-label={kudo.title}
      aria-current={active ? "true" : undefined}
      data-kudo={kudo.id}
      className={`flex flex-col gap-4 bg-[#fff8e1] text-ink ${highlight ? "h-full rounded-2xl border-4 border-gold p-5 sm:p-6" : "rounded-3xl p-6 sm:p-10"}`}
    >
      <People kudo={kudo} />
      <hr className="border-gold" />
      <p className="text-base leading-6 font-bold tracking-[0.5px] text-[#999]">
        {kudo.sentAt}
        {kudo.isEdited ? ` · ${t("edited")}` : ""}
      </p>
      <h3 className="text-center text-base leading-6 font-bold tracking-[0.5px]">
        <button
          type="button"
          onClick={() => openKudo(kudo)}
          className="cursor-pointer rounded hover:underline focus-visible:outline-2 focus-visible:outline-ink"
        >
          {kudo.title}
        </button>
      </h3>
      <div
        onClick={() => openKudo(kudo)}
        className="cursor-pointer rounded-xl border border-gold bg-gold/40 px-6 py-4 text-xl leading-8 font-bold"
      >
        <p
          className={`text-justify whitespace-pre-line ${highlight ? "line-clamp-3" : "line-clamp-5"}`}
        >
          {kudo.bodyText}
        </p>
      </div>
      {highlight ? null : <Thumbnails kudo={kudo} />}
      <Hashtags kudo={kudo} onPick={onPickHashtag} />
      <hr className="border-gold" />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <HeartButton kudo={kudo} />
        <div className="flex items-center gap-2">
          <CopyLinkButton id={kudo.id} />
          {highlight ? (
            <button
              type="button"
              onClick={() => openKudo(kudo)}
              className={FOOT_BUTTON}
            >
              {t("detail")}
              <Icon src="/assets/shared/icon-arrow-up-right.svg" />
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
