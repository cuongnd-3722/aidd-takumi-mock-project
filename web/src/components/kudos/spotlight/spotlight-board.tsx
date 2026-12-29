"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { spotlightAction } from "@/app/(protected)/kudos/actions";
import { HoverCard } from "@/components/ui/hover-card";
import { usePolling } from "@/hooks/use-polling";
import { formatKudoTime } from "@/lib/kudos";
import { formatCount } from "@/lib/kudos-board";
import {
  BOARD,
  centerView,
  fitOf,
  formatTickerTime,
  layoutSpotlight,
  matchesSearch,
  normalizeQuery,
  PAN_STEP,
  panView,
  RESET_VIEW,
  resetView,
  SEARCH_MAX,
  zoomView,
  type Size,
  type SpotlightData,
  type SpotlightNode,
  type View,
} from "@/lib/spotlight-layout";
import { useBoard } from "../board/board-provider";

const POLL_MS = 30_000;
const DRAG_START = 4;
const WHEEL_STEP = 100;
const CONTROL =
  "flex size-10 cursor-pointer items-center justify-center rounded-full border border-gold-line bg-ink/80 text-white hover:bg-gold/20 focus-visible:outline-2 focus-visible:outline-gold";
const TICKER_FADE = [
  "opacity-20",
  "opacity-35",
  "opacity-50",
  "opacity-70",
  "opacity-85",
  "opacity-100",
];

function Glyph({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d={path} />
    </svg>
  );
}

type CloudProps = {
  nodes: SpotlightNode[];
  wanted: string;
  onOpen(node: SpotlightNode, byKeyboard: boolean): void;
  onShow(node: SpotlightNode): void;
};

const Cloud = memo(function Cloud({
  nodes,
  wanted,
  onOpen,
  onShow,
}: CloudProps) {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${BOARD.width} ${BOARD.height}`}
        className="absolute inset-0 size-full text-white/10"
      >
        {nodes.map((node, index) => {
          const next = nodes[(index + 3) % nodes.length];
          return (
            <line
              key={node.id}
              x1={node.x + node.width / 2}
              y1={node.y + node.height / 2}
              x2={next.x + next.width / 2}
              y2={next.y + next.height / 2}
              stroke="currentColor"
            />
          );
        })}
      </svg>
      {nodes.map((node) => {
        const match = wanted ? matchesSearch(node.name, wanted) : undefined;
        return (
          <HoverCard
            key={node.id}
            className="absolute"
            style={{ left: node.x, top: node.y }}
            panelClassName="text-sm leading-5 font-bold"
            content={() => (
              <span className="flex flex-col">
                <span className="text-gold">{node.name}</span>
                <span className="text-[#999]">
                  {formatKudoTime(node.latestAt)}
                </span>
              </span>
            )}
          >
            <button
              type="button"
              data-node=""
              data-match={match}
              onClick={(event) => onOpen(node, event.detail === 0)}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) {
                  onShow(node);
                }
              }}
              style={{
                fontSize: node.fontSize,
                paddingInline: node.fontSize * 0.35,
              }}
              className={`cursor-pointer rounded leading-[1.4] font-bold whitespace-nowrap hover:text-[#f17676] focus-visible:outline-2 focus-visible:outline-gold ${
                match === undefined
                  ? "text-white"
                  : match
                    ? "text-gold text-glow"
                    : "text-white/25"
              }`}
            >
              {node.name}
            </button>
          </HoverCard>
        );
      })}
    </>
  );
});

export function SpotlightBoard({ initial }: { initial: SpotlightData }) {
  const t = useTranslations("kudos.board");
  const { openKudoById } = useBoard();
  const [data, setData] = useState(initial);
  const [seenInitial, setSeenInitial] = useState(initial);
  const [query, setQuery] = useState("");
  const [panZoom, setPanZoom] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [viewport, setViewport] = useState<Size>(BOARD);
  const [view, setView] = useState<View>(RESET_VIEW);
  const frame = useRef<HTMLDivElement>(null);
  const afterCloud = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  if (initial !== seenInitial) {
    setSeenInitial(initial);
    setData(initial);
  }

  usePolling(() => {
    spotlightAction().then(setData, () => undefined);
  }, POLL_MS);

  useEffect(() => {
    const node = frame.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(() => {
      const size = { width: node.clientWidth, height: node.clientHeight };
      setViewport(size);
      setView((current) =>
        current.scale === 1 ? resetView(size) : panView(current, 0, 0, size),
      );
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = frame.current;
    if (!node || !panZoom) {
      return;
    }
    let travelled = 0;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      travelled += event.deltaY;
      if (Math.abs(travelled) < WHEEL_STEP) {
        return;
      }
      const steps = travelled < 0 ? 1 : -1;
      travelled = 0;
      setView((current) => zoomView(current, steps, viewport));
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [panZoom, viewport]);

  const nodes = useMemo(() => layoutSpotlight(data.people), [data.people]);
  const wanted = normalizeQuery(query);
  const matches = wanted
    ? nodes.filter((node) => matchesSearch(node.name, wanted))
    : [];
  const zoom = view.scale * fitOf(viewport);

  const latest = useRef({ viewport, openKudoById });
  useEffect(() => {
    latest.current = { viewport, openKudoById };
  });
  const [handlers] = useState(() => ({
    open: (node: SpotlightNode, byKeyboard: boolean) => {
      if (byKeyboard || !dragged.current) {
        latest.current.openKudoById(node.latestKudoId);
      }
    },
    show: (node: SpotlightNode) =>
      setView((current) =>
        centerView(node, current.scale, latest.current.viewport),
      ),
  }));

  const search = (value: string) => {
    const next = value.slice(0, SEARCH_MAX);
    setQuery(next);
    const first = nodes.find((node) => matchesSearch(node.name, next));
    if (first) {
      setView((current) => centerView(first, current.scale, viewport));
    }
  };

  const zoomBy = (steps: number) =>
    setView((current) => {
      const next = zoomView(current, steps, viewport);
      return matches[0] ? centerView(matches[0], next.scale, viewport) : next;
    });

  const togglePanZoom = () => {
    if (panZoom) {
      setView(resetView(viewport));
    }
    setPanZoom(!panZoom);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!panZoom) {
      return;
    }
    const pans: Record<string, [number, number]> = {
      ArrowLeft: [PAN_STEP, 0],
      ArrowRight: [-PAN_STEP, 0],
      ArrowUp: [0, PAN_STEP],
      ArrowDown: [0, -PAN_STEP],
    };
    const pan = pans[event.key];
    if (pan) {
      setView(panView(view, pan[0], pan[1], viewport));
    } else if (event.key === "+" || event.key === "=") {
      zoomBy(1);
    } else if (event.key === "-" || event.key === "_") {
      zoomBy(-1);
    } else if (event.key === "0") {
      setView(resetView(viewport));
    } else {
      return;
    }
    event.preventDefault();
  };

  const endDrag = () => {
    dragged.current = drag.current?.moved ?? false;
    drag.current = null;
    setDragging(false);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!from) {
      return;
    }
    if (event.pointerType === "mouse" && !(event.buttons & 1)) {
      endDrag();
      return;
    }
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (!from.moved && Math.hypot(dx, dy) < DRAG_START) {
      return;
    }
    if (!from.moved) {
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    drag.current = { x: event.clientX, y: event.clientY, moved: true };
    setView((current) => panView(current, dx, dy, viewport));
  };

  const status = !wanted
    ? ""
    : matches.length === 0
      ? t("spot.noMatch")
      : t("spot.matches", { count: matches.length });

  return (
    <div className="relative overflow-clip rounded-3xl border border-gold-line bg-panel lg:rounded-[47px]">
      <div className="pointer-events-none relative z-10 flex flex-col items-center gap-3 px-6 pt-6 lg:absolute lg:inset-x-0 lg:top-0 lg:block lg:px-0 lg:pt-0">
        <p
          data-testid="spotlight-total"
          className="text-4xl leading-[44px] font-bold lg:pt-4 lg:text-center"
        >
          {t("total", { count: formatCount(data.total) })}
        </p>
        <div className="pointer-events-auto flex w-full max-w-[280px] flex-col gap-1 lg:absolute lg:top-6 lg:left-6 lg:w-[219px]">
          <label className="flex h-10 items-center gap-2 rounded-full border border-gold-line bg-ink/70 px-4 focus-within:outline-2 focus-within:outline-gold">
            <Glyph path="M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L21 21" />
            <input
              type="search"
              aria-label={t("spot.search")}
              placeholder={t("spot.search")}
              maxLength={SEARCH_MAX}
              value={query}
              onChange={(event) => search(event.target.value)}
              className="w-full min-w-0 bg-transparent text-sm leading-5 font-medium text-white outline-none placeholder:text-white/80"
            />
          </label>
          <p
            role="status"
            className={`px-4 text-xs leading-4 font-bold text-gold ${matches.length > 0 ? "sr-only" : ""}`}
          >
            {status}
          </p>
        </div>
      </div>

      <div className="relative">
        <div className="absolute right-6 bottom-6 z-10 flex flex-row-reverse items-center gap-2">
          <button
            type="button"
            aria-label={t("spot.panZoom")}
            title={t("spot.panZoom")}
            aria-pressed={panZoom}
            onClick={togglePanZoom}
            className={`${CONTROL} ${panZoom ? "bg-gold/30 text-gold" : ""}`}
          >
            <Glyph path="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />
          </button>
          {panZoom ? (
            <>
              <button
                type="button"
                aria-label={t("spot.reset")}
                onClick={() => setView(resetView(viewport))}
                className={CONTROL}
              >
                <Glyph path="M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500" />
              </button>
              <button
                type="button"
                aria-label={t("spot.zoomIn")}
                onClick={() => zoomBy(1)}
                className={CONTROL}
              >
                <Glyph path="M5 12h14M12 5v14" />
              </button>
              <button
                type="button"
                aria-label={t("spot.zoomOut")}
                onClick={() => zoomBy(-1)}
                className={CONTROL}
              >
                <Glyph path="M5 12h14" />
              </button>
            </>
          ) : null}
        </div>
        <a
          href="#spotlight-after"
          onClick={(event) => {
            event.preventDefault();
            afterCloud.current?.focus();
          }}
          className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-24 focus-visible:left-6 focus-visible:z-20 focus-visible:rounded focus-visible:bg-gold focus-visible:px-3 focus-visible:py-2 focus-visible:text-sm focus-visible:font-bold focus-visible:text-ink"
        >
          {t("spot.skip")}
        </a>
        <div
          ref={frame}
          data-testid="spotlight-view"
          data-scale={view.scale}
          data-x={view.x}
          data-y={view.y}
          role="group"
          aria-label={t("spot.cloud")}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerDown={(event) => {
            dragged.current = false;
            drag.current =
              panZoom && event.button === 0
                ? { x: event.clientX, y: event.clientY, moved: false }
                : null;
          }}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className={`relative h-[360px] overflow-clip focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-gold lg:aspect-[1152/548] lg:h-auto ${panZoom ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
        >
          <Image
            src="/assets/home/keyvisual.jpg"
            alt=""
            fill
            sizes="(min-width: 1024px) 1152px, 100vw"
            className="object-cover opacity-25"
          />
          <div
            className={`absolute top-0 left-0 origin-top-left motion-reduce:transition-none ${dragging ? "" : "transition-transform duration-200"}`}
            style={{
              width: BOARD.width,
              height: BOARD.height,
              transform: `translate(${view.x}px, ${view.y}px) scale(${zoom})`,
            }}
          >
            <Cloud
              nodes={nodes}
              wanted={wanted}
              onOpen={handlers.open}
              onShow={handlers.show}
            />
          </div>
          {nodes.length === 0 ? (
            <p className="absolute inset-0 flex items-center justify-center text-base font-bold text-[#999]">
              {t("empty")}
            </p>
          ) : null}
        </div>
        <span
          ref={afterCloud}
          id="spotlight-after"
          tabIndex={-1}
          className="sr-only"
        />
      </div>

      {data.ticker.length > 0 ? (
        <ol
          data-testid="spotlight-ticker"
          aria-label={t("spot.ticker")}
          className="pointer-events-none relative z-10 flex flex-col px-6 pb-6 text-sm leading-5 font-bold lg:absolute lg:bottom-6 lg:left-12 lg:px-0 lg:pb-0 lg:text-base"
        >
          {[...data.ticker].reverse().map((tick, index, all) => (
            <li
              key={tick.id}
              className={`truncate ${TICKER_FADE[TICKER_FADE.length - all.length + index]}`}
            >
              <span className="text-[#999]">{formatTickerTime(tick.at)}</span>{" "}
              <span>{tick.name}</span>{" "}
              <span className="text-white/80">{t("spot.received")}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
