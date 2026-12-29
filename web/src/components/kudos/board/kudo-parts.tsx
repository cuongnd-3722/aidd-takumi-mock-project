"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { formatCount } from "@/lib/kudos-board";
import type { BoardKudo } from "@/server/kudos";
import { LinkIcon, SendIcon } from "../icons";
import { useBoard } from "./board-provider";
import { Person } from "./person";

export const FOOT_BUTTON =
  "flex h-10 cursor-pointer items-center gap-1 rounded px-2 text-base leading-6 font-bold tracking-[0.15px] hover:bg-ink/10 focus-visible:outline-2 focus-visible:outline-ink";

export function People({ kudo }: { kudo: BoardKudo }) {
  const t = useTranslations("kudos.board");
  return (
    <div className="flex items-start gap-2 sm:gap-4">
      <Person person={kudo.sender} role="sender" anonymous={kudo.isAnonymous} />
      <span className="flex h-16 shrink-0 items-center">
        <SendIcon className="size-8" />
        <span className="sr-only">{t("sends")}</span>
      </span>
      <Person person={kudo.recipient} role="recipient" />
    </div>
  );
}

export function HeartButton({ kudo }: { kudo: BoardKudo }) {
  const t = useTranslations("kudos.board");
  const { heartOf, toggleHeart } = useBoard();
  const heart = heartOf(kudo);
  return (
    <button
      type="button"
      aria-label={t("heart")}
      aria-pressed={heart.heartedByMe}
      disabled={kudo.isMine}
      onClick={() => toggleHeart(kudo)}
      className="group flex h-10 cursor-pointer items-center gap-1 rounded text-2xl leading-8 font-bold focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-not-allowed"
    >
      {formatCount(heart.heartPoints)}
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={`size-8 transition-transform group-enabled:group-hover:scale-110 ${heart.heartedByMe ? "fill-danger" : "fill-[#b0b0b0]"}`}
      >
        <path d="M12 21s-7.500-4.600-9.700-9.100C.7 8.600 2.500 4.500 6.300 4.500c2.200 0 3.900 1.200 5.700 3.300 1.800-2.100 3.500-3.300 5.700-3.300 3.800 0 5.600 4.100 4 7.400C19.500 16.400 12 21 12 21z" />
      </svg>
    </button>
  );
}

export function CopyLinkButton({ id }: { id: string }) {
  const t = useTranslations("kudos.board");
  const { copyLink } = useBoard();
  return (
    <button type="button" onClick={() => copyLink(id)} className={FOOT_BUTTON}>
      {t("copyLink")}
      <LinkIcon />
    </button>
  );
}

export function Hashtags({
  kudo,
  onPick,
  wrap = false,
}: {
  kudo: BoardKudo;
  onPick?(id: number): void;
  wrap?: boolean;
}) {
  return (
    <p
      className={`text-base leading-6 font-bold tracking-[0.5px] text-danger ${wrap ? "" : "truncate"}`}
    >
      {kudo.hashtags.map((tag) =>
        onPick ? (
          <button
            key={tag.id}
            type="button"
            onClick={() => onPick(tag.id)}
            className="mr-2 cursor-pointer rounded hover:underline focus-visible:outline-2 focus-visible:outline-ink"
          >
            #{tag.name}
          </button>
        ) : (
          <span key={tag.id} className="mr-2">
            #{tag.name}
          </span>
        ),
      )}
    </p>
  );
}

export function Thumbnails({ kudo }: { kudo: BoardKudo }) {
  const t = useTranslations("kudos.board");
  const { viewImage } = useBoard();
  if (kudo.imageUrls.length === 0) {
    return null;
  }
  return (
    <ul className="flex flex-wrap gap-4">
      {kudo.imageUrls.map((url, index) => (
        <li key={url}>
          <button
            type="button"
            aria-label={t("viewImage", { index: index + 1 })}
            onClick={() =>
              viewImage({ url, alt: t("image", { index: index + 1 }) })
            }
            className="block cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-ink"
          >
            <Image
              src={url}
              alt=""
              width={88}
              height={88}
              unoptimized
              className="size-[88px] rounded border border-gold object-cover"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
