"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

type HoverCardProps = {
  children: ReactNode;
  content: ReactNode | (() => ReactNode);
  /** Names a card that holds controls; without it the card is a plain tooltip. */
  label?: string;
  className?: string;
  style?: CSSProperties;
  panelClassName?: string;
};

type Place = { left: number; top: number; above: number };

const PANEL_WIDTH = 344;
const SETTLE_MS = 250;

export function HoverCard({
  children,
  content,
  label,
  className = "",
  style,
  panelClassName = "",
}: HoverCardProps) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const openedAt = useRef(0);
  const touched = useRef(false);
  const [place, setPlace] = useState<Place | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!place) {
      return;
    }
    const close = () => setPlace(null);
    const onScroll = () => {
      if (performance.now() - openedAt.current > SETTLE_MS) {
        close();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!anchor.current?.contains(event.target as Node)) {
        close();
      }
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [place]);

  const open = () => {
    clearTimeout(timer.current);
    if (place || !anchor.current) {
      return;
    }
    const rect = anchor.current.getBoundingClientRect();
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - PANEL_WIDTH - 8),
    );
    openedAt.current = performance.now();
    setPlace({ left, top: rect.bottom + 6, above: rect.top - 6 });
  };

  const closeSoon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPlace(null), 150);
  };

  return (
    <span
      ref={anchor}
      className={`inline-flex ${className}`}
      style={style}
      aria-describedby={place && !label ? id : undefined}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") {
          open();
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") {
          closeSoon();
        }
      }}
      onPointerDownCapture={(event) => {
        touched.current = event.pointerType === "touch";
      }}
      onClickCapture={(event) => {
        if (touched.current && !place) {
          event.preventDefault();
          event.stopPropagation();
          open();
        }
        touched.current = false;
      }}
      onFocus={open}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          closeSoon();
        }
      }}
    >
      {children}
      {place ? (
        <span
          id={id}
          role={label ? "group" : "tooltip"}
          aria-label={label}
          popover="manual"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("button")) {
              setPlace(null);
            }
          }}
          ref={(node) => {
            if (!node) {
              return;
            }
            if (!node.matches(":popover-open")) {
              node.showPopover();
            }
            const height = node.offsetHeight;
            if (
              place.top + height > window.innerHeight - 8 &&
              place.above - height >= 8
            ) {
              node.style.top = `${place.above - height}px`;
            }
          }}
          style={{
            inset: "auto",
            left: place.left,
            top: place.top,
            maxWidth: `min(${PANEL_WIDTH}px, calc(100vw - 16px))`,
          }}
          className={`fixed m-0 block overflow-visible rounded-2xl border border-line bg-panel p-4 text-left text-white shadow-xl ${panelClassName}`}
        >
          {typeof content === "function" ? content() : content}
        </span>
      ) : null}
    </span>
  );
}
