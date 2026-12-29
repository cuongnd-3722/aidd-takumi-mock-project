"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { ChevronIcon } from "@/components/kudos/icons";
import { profileHref, type ProfileTab } from "@/lib/profile";

type ProfileTabsProps = {
  active: ProfileTab;
  labels: Record<ProfileTab, string>;
};

const TABS: ProfileTab[] = ["received", "sent"];

export function ProfileTabs({ active, labels }: ProfileTabsProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((value) => !value)}
        className="flex h-14 cursor-pointer items-center gap-2 rounded border border-gold-line bg-gold/10 px-4 text-base leading-6 font-bold tracking-[0.15px] hover:bg-gold/20 focus-visible:outline-2 focus-visible:outline-gold"
      >
        {labels[active]}
        <ChevronIcon className="shrink-0" />
      </button>
      {open ? (
        <ul
          id={listId}
          className="absolute top-full right-0 z-30 mt-1 flex w-max min-w-full flex-col rounded-lg border border-gold-line bg-panel p-1.5"
        >
          {TABS.map((tab) => (
            <li key={tab}>
              <Link
                href={profileHref(tab)}
                scroll={false}
                aria-current={tab === active ? "true" : undefined}
                onClick={() => {
                  setOpen(false);
                  button.current?.focus();
                }}
                className={`flex h-14 items-center rounded px-4 text-base leading-6 font-bold tracking-[0.15px] whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold ${tab === active ? "bg-gold/20 text-gold text-glow" : "hover:bg-gold/10"}`}
              >
                {labels[tab]}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
