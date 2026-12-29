"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { profilePreviewAction } from "@/app/(protected)/kudos/actions";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { HoverCard } from "@/components/ui/hover-card";
import { Icon } from "@/components/ui/icon";
import type { HeroTitle, KudoPerson } from "@/lib/kudos";
import type { ProfilePreview } from "@/server/kudos";
import { useKudosUi } from "../kudos-ui-provider";
import { useBoard } from "./board-provider";

export function HeroBadge({
  title,
  large = false,
}: {
  title: HeroTitle;
  large?: boolean;
}) {
  const t = useTranslations("kudos.rules.hero");
  return (
    <Image
      src={`/assets/kudos/hero-${title}.webp`}
      alt={t(`${title}.name`)}
      width={large ? 218 : 109}
      height={large ? 38 : 19}
      className={large ? "h-[38px] w-[218px]" : "h-[19px] w-[109px]"}
    />
  );
}

function HeroHover({ title }: { title: HeroTitle }) {
  const t = useTranslations("kudos.rules.hero");
  return (
    <HoverCard
      panelClassName="w-[304px]"
      content={
        <span className="flex flex-col gap-2">
          <HeroBadge title={title} large />
          <span className="text-sm leading-5 font-bold">
            {t(`${title}.rule`)}
          </span>
          <span className="text-sm leading-5 font-bold text-[#999]">
            {t(`${title}.text`)}
          </span>
        </span>
      }
    >
      <span
        tabIndex={0}
        className="inline-flex rounded-full focus-visible:outline-2 focus-visible:outline-ink"
      >
        <HeroBadge title={title} />
      </span>
    </HoverCard>
  );
}

function PreviewPanel({ person }: { person: KudoPerson & { id: string } }) {
  const t = useTranslations("kudos.board.preview");
  const { meId, closeKudo } = useBoard();
  const { openWriteKudo } = useKudosUi();
  const [preview, setPreview] = useState<ProfilePreview | null>(null);

  useEffect(() => {
    let live = true;
    profilePreviewAction(person.id).then(
      (found) => live && setPreview(found),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [person.id]);

  const stats = preview?.stats;
  const hero = stats?.heroTitle ?? person.heroTitle;
  return (
    <span className="flex w-[310px] max-w-full flex-col gap-2">
      <span className="text-[22px] leading-7 text-gold">{person.name}</span>
      {person.departmentCode ? (
        <span className="text-sm leading-5 font-medium text-[#999]">
          {t("unit", { code: person.departmentCode })}
        </span>
      ) : null}
      {hero ? <HeroBadge title={hero} large /> : null}
      <span className="my-2 h-px bg-line" />
      <span className="text-base leading-6">
        {t("received")}{" "}
        <span className="font-medium text-gold">
          {stats ? stats.kudosReceived : "…"}
        </span>
      </span>
      <span className="text-base leading-6">
        {t("sent")}{" "}
        <span className="font-medium text-gold">
          {stats ? stats.kudosSent : "…"}
        </span>
      </span>
      {person.id === meId ? null : (
        <Button
          className="mt-2 h-10 w-full rounded font-medium"
          onClick={() => {
            closeKudo();
            openWriteKudo({
              id: person.id,
              name: person.name,
              avatarUrl: person.avatarUrl,
              departmentCode: person.departmentCode,
            });
          }}
        >
          <Icon src="/assets/home/icon-pen.svg" />
          {t("send")}
        </Button>
      )}
    </span>
  );
}

function AnonymousAvatar({ size }: { size: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-[#d9d9d9] text-[#3c4a52]"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 24 24"
        width={size * 0.6}
        height={size * 0.6}
        fill="currentColor"
      >
        <path d="M8.2 4h7.6l1.5 5.500H21v1.500H3V9.500h3.700zM7 13a3.500 3.500 0 0 1 3.400 2.700 2.700 2.700 0 0 1 3.200 0A3.500 3.500 0 1 1 17 20a3.500 3.500 0 0 1-3.500-3 1.500 1.500 0 0 0-3 0A3.500 3.500 0 1 1 7 13zm0 1.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" />
      </svg>
    </span>
  );
}

type PersonProps = {
  person: KudoPerson;
  role: "sender" | "recipient";
  anonymous?: boolean;
};

export function Person({ person, role, anonymous = false }: PersonProps) {
  const t = useTranslations("kudos.board");
  const known =
    person.id !== null && !anonymous ? { ...person, id: person.id } : null;
  return (
    <div
      data-testid={role}
      className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center"
    >
      {known ? (
        <Link href={`/profile/${known.id}`} tabIndex={-1} aria-hidden="true" className="rounded-full">
          <Avatar name={person.name} src={person.avatarUrl} size={64} />
        </Link>
      ) : (
        <AnonymousAvatar size={64} />
      )}
      {known ? (
        <HoverCard
          label={person.name}
          content={() => <PreviewPanel person={known} />}
          className="max-w-full"
        >
          <Link
            href={`/profile/${known.id}`}
            className="truncate text-base leading-6 font-bold tracking-[0.15px] hover:underline focus-visible:outline-2 focus-visible:outline-ink"
          >
            {person.name}
          </Link>
        </HoverCard>
      ) : (
        <span className="max-w-full truncate text-base leading-6 font-bold tracking-[0.15px]">
          {person.name}
        </span>
      )}
      {known ? (
        <span className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm leading-5 font-bold tracking-[0.1px] text-[#999]">
          {person.departmentCode}
          {person.starLevel > 0 ? (
            <span title={t("starsHint")} className="text-[#d4a017]">
              <span aria-hidden="true">{"★".repeat(person.starLevel)}</span>
              <span className="sr-only">
                {t("stars", { count: person.starLevel })}
              </span>
            </span>
          ) : null}
          {person.departmentCode && person.heroTitle ? (
            <span aria-hidden="true">•</span>
          ) : null}
          {person.heroTitle ? <HeroHover title={person.heroTitle} /> : null}
        </span>
      ) : (
        <span className="text-sm leading-5 font-bold tracking-[0.1px] text-[#999]">
          {t("anonymous")}
        </span>
      )}
    </div>
  );
}
