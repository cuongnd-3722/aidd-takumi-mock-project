"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { BoardKudo } from "@/server/kudos";
import {
  CopyLinkButton,
  FOOT_BUTTON,
  Hashtags,
  HeartButton,
  People,
  Thumbnails,
} from "./kudo-parts";

type KudoDetailProps = {
  kudo: BoardKudo;
  titleId?: string;
  close: { onClick(): void } | { href: string };
};

export function KudoDetail({ kudo, titleId, close }: KudoDetailProps) {
  const t = useTranslations("kudos.board");
  return (
    <div className="flex flex-col gap-4 text-ink">
      <People kudo={kudo} />
      <p className="text-base leading-6 font-bold tracking-[0.5px] text-[#999]">
        {kudo.sentAt}
        {kudo.isEdited ? ` · ${t("edited")}` : ""}
      </p>
      <h2
        id={titleId}
        className="text-center text-base leading-6 font-bold tracking-[0.5px]"
      >
        {kudo.title}
      </h2>
      <div
        className="kudo-body rounded-xl border border-gold bg-gold/40 px-6 py-4 text-xl leading-8 font-bold wrap-anywhere sm:text-2xl"
        dangerouslySetInnerHTML={{ __html: kudo.bodyHtml }}
      />
      <Thumbnails kudo={kudo} />
      <Hashtags kudo={kudo} wrap />
      <hr className="border-gold" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <HeartButton kudo={kudo} />
        <div className="flex items-center gap-2">
          <CopyLinkButton id={kudo.id} />
          {"href" in close ? (
            <Link href={close.href} className={FOOT_BUTTON}>
              {t("close")}
            </Link>
          ) : (
            <button
              type="button"
              onClick={close.onClick}
              className={FOOT_BUTTON}
            >
              {t("close")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
