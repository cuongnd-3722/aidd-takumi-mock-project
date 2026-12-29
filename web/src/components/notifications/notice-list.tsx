"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { unopenedBoxesAction } from "@/app/(protected)/notifications/actions";
import { useKudosUi } from "@/components/kudos/kudos-ui-provider";
import { useToast } from "@/hooks/use-toast";
import {
  isUnread,
  noticeMessage,
  relativeTime,
  type Notice,
} from "@/lib/notifications";
import { NoticeIcon } from "./notice-icon";
import { useNotices } from "./notices-provider";

type NoticeListProps = { items: Notice[]; onLeave?(): void };

export function NoticeList({ items, onLeave }: NoticeListProps) {
  const t = useTranslations("kudos");
  const { seen, read } = useNotices();
  const { openSecretBox } = useKudosUi();
  const toast = useToast();
  const [now] = useState(() => Date.now());

  const messageOf = (notice: Notice): string => {
    const { key, values, title } = noticeMessage(notice);
    return t(
      `notifications.types.${key}`,
      title ? { ...values, title: t(`rules.hero.${title}.name`) } : values,
    );
  };

  const pick = (notice: Notice, unread: boolean) => {
    if (unread) {
      read(notice.id);
    }
    if (notice.type === "secret_box") {
      onLeave?.();
      unopenedBoxesAction().then(openSecretBox, () =>
        toast.show(t("notifications.failed")),
      );
    }
  };

  return (
    <ul aria-label={t("notifications.title")} className="flex flex-col">
      {items.map((notice) => {
        const unread = isUnread(notice, seen);
        const time = relativeTime(notice.createdAt, now);
        return (
          <li
            key={notice.id}
            data-unread={unread}
            className={`grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4 border-b border-line px-4 py-4 sm:gap-x-7 hover:bg-white/5`}
          >
            <NoticeIcon type={notice.type} />
            <div className="flex min-w-0 flex-col items-start">
              <button
                type="button"
                onClick={() => pick(notice, unread)}
                className="cursor-pointer text-left text-base leading-6 font-bold tracking-[0.15px] break-words whitespace-pre-line hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
              >
                {messageOf(notice)}
              </button>
              {notice.type === "kudo_hidden" ? (
                <Link
                  href="/standards"
                  onClick={onLeave}
                  className="mt-3 flex items-center gap-2 text-sm leading-5 font-bold underline hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
                >
                  {t("notifications.standards")}
                  <svg
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                    className="size-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.500"
                  >
                    <path d="M3 13 13 3M5 3h8v8" />
                  </svg>
                </Link>
              ) : null}
              <time
                dateTime={notice.createdAt}
                suppressHydrationWarning
                className="mt-2 text-xs leading-4 font-bold text-[#999]"
              >
                {t(`notifications.time.${time.unit}`, { count: time.count })}
              </time>
            </div>
            <span className="flex w-2 items-center">
              {unread ? (
                <span className="size-2 rounded-full bg-danger">
                  <span className="sr-only">{t("notifications.unread")}</span>
                </span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
