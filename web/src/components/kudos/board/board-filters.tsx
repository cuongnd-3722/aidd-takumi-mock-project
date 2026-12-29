"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useDismiss } from "@/hooks/use-dismiss";
import { boardHref, toggleFilter, type BoardFilters } from "@/lib/kudos-board";
import { ChevronIcon } from "../icons";

type Option = { id: number; label: string };

type FilterProps = {
  label: string;
  valueLabel: string;
  options: Option[];
  selected: number | null;
  onPick(id: number): void;
};

function Filter({ label, valueLabel, options, selected, onPick }: FilterProps) {
  const listId = useId();
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useDismiss(container, open, () => setOpen(false));
  const current = options.find((option) => option.id === selected);

  const focusOption = (index: number) => {
    const items =
      container.current?.querySelectorAll<HTMLElement>('[role="option"]');
    items?.[(index + items.length) % items.length]?.focus();
  };

  useEffect(() => {
    if (open) {
      const list = container.current;
      (
        list?.querySelector<HTMLElement>(
          '[role="option"][aria-selected="true"]',
        ) ?? list?.querySelector<HTMLElement>('[role="option"]')
      )?.focus();
    }
  }, [open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) {
      button.current?.focus();
    }
  };

  const pick = (id: number) => {
    setOpen(false);
    button.current?.focus();
    onPick(id);
  };

  return (
    <div
      ref={container}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={
          current ? valueLabel.replace("{value}", current.label) : label
        }
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            if (open) {
              focusOption(0);
            } else {
              setOpen(true);
            }
          }
        }}
        className={`flex h-14 max-w-[220px] cursor-pointer items-center gap-2 rounded border border-gold-line px-4 text-base leading-6 font-bold tracking-[0.15px] hover:bg-gold/20 focus-visible:outline-2 focus-visible:outline-gold ${current ? "bg-gold/25 text-gold" : "bg-gold/10"}`}
      >
        <span className="truncate">{current?.label ?? label}</span>
        <ChevronIcon className="shrink-0" />
      </button>
      {open ? (
        <div
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute top-full right-0 z-30 mt-1 flex max-h-[348px] w-max max-w-[min(320px,90vw)] min-w-full flex-col overflow-y-auto rounded-lg border border-gold-line bg-panel p-1.5"
        >
          {options.map((option, index) => (
            <div
              key={option.id}
              role="option"
              tabIndex={-1}
              aria-selected={option.id === selected}
              onClick={() => pick(option.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  pick(option.id);
                } else if (
                  event.key === "ArrowDown" ||
                  event.key === "ArrowUp"
                ) {
                  event.preventDefault();
                  focusOption(index + (event.key === "ArrowDown" ? 1 : -1));
                } else if (event.key === "Home" || event.key === "End") {
                  event.preventDefault();
                  focusOption(event.key === "Home" ? 0 : -1);
                } else if (event.key === "Escape") {
                  close(true);
                }
              }}
              className={`flex h-14 shrink-0 cursor-pointer items-center rounded px-4 text-base leading-6 font-bold tracking-[0.15px] whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold ${option.id === selected ? "bg-gold/20 text-gold text-glow" : "hover:bg-gold/10"}`}
            >
              {option.label}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function useBoardFilters(filters: BoardFilters) {
  const router = useRouter();
  return (key: keyof BoardFilters, id: number) =>
    router.push(boardHref(toggleFilter(filters, key, id)), { scroll: false });
}

type BoardFiltersProps = {
  filters: BoardFilters;
  hashtags: Option[];
  departments: Option[];
  labels: {
    hashtag: string;
    department: string;
    hashtagValue: string;
    departmentValue: string;
  };
};

export function BoardFilterBar({
  filters,
  hashtags,
  departments,
  labels,
}: BoardFiltersProps) {
  const setFilter = useBoardFilters(filters);
  return (
    <div className="flex flex-wrap gap-2">
      <Filter
        label={labels.hashtag}
        valueLabel={labels.hashtagValue}
        options={hashtags}
        selected={filters.hashtagId}
        onPick={(id) => setFilter("hashtagId", id)}
      />
      <Filter
        label={labels.department}
        valueLabel={labels.departmentValue}
        options={departments}
        selected={filters.departmentId}
        onPick={(id) => setFilter("departmentId", id)}
      />
    </div>
  );
}
