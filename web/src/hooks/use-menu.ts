"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useDismiss } from "./use-dismiss";

const ITEMS = '[role^="menuitem"]';

export function useMenu() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    if (containerRef.current?.contains(document.activeElement)) {
      triggerRef.current?.focus();
    }
    setOpen(false);
  }, []);
  const toggle = useCallback(() => setOpen((value) => !value), []);
  useDismiss(containerRef, open, close);

  useEffect(() => {
    if (!open) {
      return;
    }
    const container = containerRef.current;
    const first = container?.querySelector<HTMLElement>(`${ITEMS}[aria-checked="true"]`) ?? container?.querySelector<HTMLElement>(ITEMS);
    first?.focus();
  }, [open]);

  const onMenuKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    const items = [...(containerRef.current?.querySelectorAll<HTMLElement>(ITEMS) ?? [])];
    const current = items.indexOf(document.activeElement as HTMLElement);
    const targets: Record<string, number> = {
      ArrowDown: (current + 1) % items.length,
      ArrowUp: (current - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    };
    if (event.key in targets) {
      event.preventDefault();
      items[targets[event.key]]?.focus();
    }
  }, []);

  return { open, toggle, close, containerRef, triggerRef, onMenuKeyDown };
}
