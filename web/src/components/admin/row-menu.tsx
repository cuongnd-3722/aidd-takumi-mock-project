"use client";

import { useEffect, useState } from "react";
import { useMenu } from "@/hooks/use-menu";

const ITEM_HEIGHT = 44;
const MENU_PADDING = 14;
const GAP = 4;

export type RowMenuItem = { label: string; onSelect(): void };

export function RowMenu({
  label,
  items,
  disabled = false,
}: {
  label: string;
  items: RowMenuItem[];
  disabled?: boolean;
}) {
  const { open, toggle, close, containerRef, triggerRef, onMenuKeyDown } =
    useMenu();
  const [at, setAt] = useState({ top: 0, right: 0 });
  const height = items.length * ITEM_HEIGHT + MENU_PADDING;

  useEffect(() => {
    if (!open) {
      return;
    }
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);

  return (
    <div ref={containerRef} className="inline-flex">
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-disabled={disabled || undefined}
        onClick={() => {
          if (disabled) {
            return;
          }
          const rect = triggerRef.current?.getBoundingClientRect();
          if (rect) {
            const below = rect.bottom + GAP;
            setAt({
              top:
                below + height > window.innerHeight
                  ? Math.max(GAP, rect.top - GAP - height)
                  : below,
              right: document.documentElement.clientWidth - rect.right,
            });
          }
          toggle();
        }}
        className="flex size-9 cursor-pointer items-center justify-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold aria-disabled:cursor-wait aria-disabled:opacity-50"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <circle cx="12" cy="12" r="9" />
          <circle cx="8" cy="12" r="1" fill="currentColor" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
          <circle cx="16" cy="12" r="1" fill="currentColor" />
        </svg>
      </button>
      {open ? (
        <div
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
          style={{ top: at.top, right: at.right }}
          className="fixed z-50 flex min-w-36 flex-col rounded-lg border border-gold-line bg-panel p-1.5 text-white"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                item.onSelect();
              }}
              className="flex h-11 cursor-pointer items-center rounded px-4 text-left text-sm font-bold whitespace-nowrap hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold"
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
