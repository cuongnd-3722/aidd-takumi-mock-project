"use client";

import { useId, useRef, useState } from "react";
import { KUDO_LIMITS, toggleHashtag } from "@/lib/kudo-form";
import type { Hashtag } from "@/server/content";
import { CheckIcon, CloseIcon, PlusIcon } from "./icons";

type HashtagFieldProps = {
  hashtags: Hashtag[];
  value: number[];
  onChange(ids: number[]): void;
  invalid: boolean;
  describedBy?: string;
  labels: { title: string; list: string; add: string; max: string; remove(name: string): string };
};

export function HashtagField({ hashtags, value, onChange, invalid, describedBy, labels }: HashtagFieldProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const full = value.length >= KUDO_LIMITS.hashtags;

  const focusOption = (index: number) => {
    const options = container.current?.querySelectorAll<HTMLElement>('[role="option"]');
    options?.[(index + options.length) % options.length]?.focus();
  };

  const close = () => {
    setOpen(false);
    (addButton.current ?? container.current?.querySelector<HTMLElement>("button"))?.focus();
  };

  return (
    <div
      ref={container}
      className="relative flex min-w-0 flex-1 flex-wrap gap-2"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          close();
        }
      }}
    >
      {hashtags
        .filter((tag) => value.includes(tag.id))
        .map((tag) => (
          <span
            key={tag.id}
            className="flex h-12 items-center gap-2 rounded-lg border border-gold-line bg-white py-2 pr-2 pl-4 text-base leading-6 font-bold tracking-[0.15px]"
          >
            #{tag.name}
            <button
              type="button"
              aria-label={labels.remove(tag.name)}
              onClick={() => {
                onChange(value.filter((id) => id !== tag.id));
                requestAnimationFrame(() => addButton.current?.focus());
              }}
              className="flex size-6 cursor-pointer items-center justify-center rounded hover:bg-ink/10 focus-visible:outline-2 focus-visible:outline-gold-line"
            >
              <CloseIcon className="size-5" />
            </button>
          </span>
        ))}
      {full ? null : (
        <button
          ref={addButton}
          type="button"
          aria-label={labels.add}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-describedby={invalid ? describedBy : undefined}
          onClick={() => setOpen((current) => !current)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && open) {
              event.preventDefault();
              focusOption(0);
            }
          }}
          className={`flex h-12 cursor-pointer items-center gap-1 rounded-lg border bg-white px-2 text-left hover:bg-gold/30 focus-visible:outline-2 focus-visible:outline-gold-line ${invalid ? "border-danger" : "border-gold-line"}`}
        >
          <PlusIcon className="text-gold-line" />
          <span className="flex flex-col">
            <span className="text-base leading-5 font-bold tracking-[0.15px]">{labels.title}</span>
            <span className="text-[11px] leading-4 font-bold tracking-[0.5px] text-[#999]">{labels.max}</span>
          </span>
        </button>
      )}
      {open ? (
        <div
          ref={(list) => list?.scrollIntoView({ block: "nearest" })}
          id={listId}
          role="listbox"
          aria-label={labels.list}
          aria-multiselectable="true"
          className="absolute top-full left-0 z-50 mt-1 flex max-h-80 w-[min(318px,100%)] flex-col overflow-y-auto rounded-lg border border-gold-line bg-panel p-1.5 text-white"
        >
          {hashtags.map((tag, index) => {
            const selected = value.includes(tag.id);
            const disabled = full && !selected;
            const toggle = () => {
              if (!disabled) {
                onChange(toggleHashtag(value, tag.id));
              }
            };
            return (
              <div
                key={tag.id}
                role="option"
                tabIndex={-1}
                aria-selected={selected}
                aria-disabled={disabled}
                onClick={toggle}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    toggle();
                  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    focusOption(index + (event.key === "ArrowDown" ? 1 : -1));
                  }
                }}
                className={`flex h-10 shrink-0 cursor-pointer items-center justify-between gap-2 rounded px-4 text-base leading-6 font-bold tracking-[0.15px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold ${selected ? "bg-gold/20" : "hover:bg-gold/10"} ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
              >
                <span className="truncate">#{tag.name}</span>
                {selected ? <CheckIcon /> : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
