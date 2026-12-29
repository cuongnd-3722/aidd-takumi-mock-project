"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { useKudosUi } from "@/components/kudos/kudos-ui-provider";

const ACTION =
  "flex h-16 cursor-pointer items-center gap-2 rounded bg-gold px-4 text-2xl leading-8 font-bold whitespace-nowrap text-ink hover:brightness-95 focus-visible:outline-2 focus-visible:outline-white";

type QuickActionsProps = { labels: { open: string; rules: string; writeKudos: string; close: string } };

export function QuickActions({ labels }: QuickActionsProps) {
  const [open, setOpen] = useState(false);
  const { openRules, openWriteKudo } = useKudosUi();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const firstActionRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      firstActionRef.current?.focus();
    } else if (wasOpen.current) {
      triggerRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  return (
    <div
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
        }
      }}
      className="fixed right-[19px] bottom-8 z-30 flex flex-col items-end gap-5"
    >
      {open ? (
        <>
          <button ref={firstActionRef} type="button" onClick={openRules} className={ACTION}>
            <Image src="/assets/home/icon-saa.svg" alt="" width={24} height={24} />
            {labels.rules}
          </button>
          <button type="button" onClick={() => openWriteKudo()} className={ACTION}>
            <Icon src="/assets/home/icon-pen.svg" />
            {labels.writeKudos}
          </button>
          <button
            type="button"
            aria-label={labels.close}
            onClick={() => setOpen(false)}
            className="flex size-14 cursor-pointer items-center justify-center rounded-full bg-danger hover:brightness-95 focus-visible:outline-2 focus-visible:outline-white"
          >
            <Icon src="/assets/home/icon-close.svg" />
          </button>
        </>
      ) : null}
      <button
        ref={triggerRef}
        type="button"
        aria-label={labels.open}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={`h-16 cursor-pointer items-center gap-2 rounded-full bg-gold px-4 text-2xl leading-8 font-bold text-ink shadow-glow hover:brightness-95 focus-visible:outline-2 focus-visible:outline-white ${open ? "hidden" : "flex"}`}
      >
        <Icon src="/assets/home/icon-pen.svg" />
        <span aria-hidden="true">/</span>
        <Image src="/assets/home/icon-saa.svg" alt="" width={24} height={24} />
      </button>
    </div>
  );
}
