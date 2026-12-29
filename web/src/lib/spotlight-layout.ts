export type SpotlightPerson = {
  id: string;
  name: string;
  kudos: number;
  latestKudoId: string;
  latestAt: string;
};
export type SpotlightNode = SpotlightPerson & Box & { fontSize: number };
export type SpotlightTick = { id: string; name: string; at: string };
export type SpotlightData = {
  total: number;
  people: SpotlightPerson[];
  ticker: SpotlightTick[];
};
export type View = { scale: number; x: number; y: number };
export type Size = { width: number; height: number };
type Box = { x: number; y: number; width: number; height: number };

export const BOARD: Size = { width: 1152, height: 548 };
export const FONT_MIN = 11;
export const FONT_MAX = 24;
export const SCALE_MIN = 1;
export const SCALE_MAX = 4;
export const SCALE_STEP = 0.5;
export const PAN_STEP = 80;
export const TICKER_SIZE = 6;
export const SPOTLIGHT_PEOPLE_MAX = 300;
export const SEARCH_MAX = 100;
export const RESET_VIEW: View = { scale: 1, x: 0, y: 0 };

const EDGE = 24;
const GAP = 6;
const TRIES = 120;
const SCAN_STEP = 6;
const ROOMY_CROWD = 50;
const CROWD_SCALE_MIN = 0.4;
const CHAR_WIDTH = 0.62;
const LINE_HEIGHT = 1.4;
const NODE_WIDTH_MAX = 560;

/** Parts of the board kept free for the search box and total, the ticker, and the pan/zoom control. */
export const RESERVED: Box[] = [
  { x: 0, y: 0, width: BOARD.width, height: 88 },
  { x: 0, y: 388, width: 500, height: 160 },
  { x: 1040, y: 460, width: 112, height: 88 },
];
const SAFE: Box = {
  x: 500 + EDGE,
  y: 88,
  width: 1040 - 500 - 2 * EDGE,
  height: 460 - 88,
};

const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

const overlaps = (a: Box, b: Box, gap = 0) =>
  a.x < b.x + b.width + gap &&
  b.x < a.x + a.width + gap &&
  a.y < b.y + b.height + gap &&
  b.y < a.y + a.height + gap;

function seedOf(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function fontSizeFor(kudos: number, max: number): number {
  if (max <= 1) {
    return FONT_MIN;
  }
  const share = clamp((kudos - 1) / (max - 1), 0, 1);
  return Math.round((FONT_MIN + (FONT_MAX - FONT_MIN) * share) * 10) / 10;
}

/** Names are drawn smaller as the crowd grows, so that they still fit without overlapping. */
export function crowdScale(count: number): number {
  return clamp(Math.sqrt(ROOMY_CROWD / Math.max(1, count)), CROWD_SCALE_MIN, 1);
}

export function layoutSpotlight(people: SpotlightPerson[]): SpotlightNode[] {
  const max = people.reduce((most, person) => Math.max(most, person.kudos), 0);
  const shrink = crowdScale(people.length);
  const gap = GAP * shrink;
  const ordered = [...people].sort(
    (a, b) => b.kudos - a.kudos || a.id.localeCompare(b.id),
  );
  const whole: Box = {
    x: EDGE,
    y: EDGE,
    width: BOARD.width - 2 * EDGE,
    height: BOARD.height - 2 * EDGE,
  };
  const placed: SpotlightNode[] = [];
  let full: { width: number; height: number } | null = null;
  for (const person of ordered) {
    const fontSize =
      Math.round(fontSizeFor(person.kudos, max) * shrink * 10) / 10;
    const width = Math.min(
      NODE_WIDTH_MAX,
      Math.ceil(person.name.length * fontSize * CHAR_WIDTH + fontSize * 0.7),
    );
    const height = Math.ceil(fontSize * LINE_HEIGHT);
    const random = randomFrom(seedOf(person.id));
    const within = (area: Box): Box => ({
      x: Math.round(area.x + random() * Math.max(0, area.width - width)),
      y: Math.round(area.y + random() * Math.max(0, area.height - height)),
      width,
      height,
    });
    const isFree = (candidate: Box) =>
      !RESERVED.some((zone) => overlaps(candidate, zone)) &&
      !placed.some((node) => overlaps(candidate, node, gap));
    let spot: Box | null = null;
    for (let attempt = 0; attempt < TRIES && !spot; attempt += 1) {
      const candidate = within(whole);
      spot = isFree(candidate) ? candidate : null;
    }
    const scan = !full || width < full.width || height < full.height;
    for (
      let y = whole.y;
      scan && y + height <= whole.y + whole.height && !spot;
      y += SCAN_STEP
    ) {
      for (
        let x = whole.x;
        x + width <= whole.x + whole.width && !spot;
        x += SCAN_STEP
      ) {
        const candidate = { x, y, width, height };
        spot = isFree(candidate) ? candidate : null;
      }
    }
    if (scan && !spot) {
      full = { width, height };
    }
    placed.push({ ...person, ...(spot ?? within(SAFE)), fontSize });
  }
  return placed;
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();

export function normalizeQuery(query: string): string {
  return query.trim().slice(0, SEARCH_MAX);
}

export function matchesSearch(name: string, query: string): boolean {
  const wanted = plain(normalizeQuery(query));
  return wanted !== "" && plain(name).includes(wanted);
}

const TICKER_TIME = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

export function formatTickerTime(iso: string): string {
  const parts = Object.fromEntries(
    TICKER_TIME.formatToParts(new Date(iso)).map((part) => [
      part.type,
      part.value,
    ]),
  );
  return `${parts.hour}:${parts.minute}${parts.dayPeriod}`;
}

/** How much the board is enlarged so that it covers the viewport at scale 1. */
export function fitOf(viewport: Size): number {
  return Math.max(viewport.width / BOARD.width, viewport.height / BOARD.height);
}

function bounded(view: View, viewport: Size): View {
  const zoom = view.scale * fitOf(viewport);
  const x = clamp(view.x, viewport.width - BOARD.width * zoom, 0);
  const y = clamp(view.y, viewport.height - BOARD.height * zoom, 0);
  return { scale: view.scale, x: Math.round(x) || 0, y: Math.round(y) || 0 };
}

export function resetView(viewport: Size = BOARD): View {
  const fit = fitOf(viewport);
  return bounded(
    {
      scale: 1,
      x: (viewport.width - BOARD.width * fit) / 2,
      y: (viewport.height - BOARD.height * fit) / 2,
    },
    viewport,
  );
}

export function zoomView(
  view: View,
  steps: number,
  viewport: Size = BOARD,
): View {
  const scale = clamp(view.scale + steps * SCALE_STEP, SCALE_MIN, SCALE_MAX);
  const ratio = scale / view.scale;
  const centre = { x: viewport.width / 2, y: viewport.height / 2 };
  return bounded(
    {
      scale,
      x: centre.x - (centre.x - view.x) * ratio,
      y: centre.y - (centre.y - view.y) * ratio,
    },
    viewport,
  );
}

export function panView(
  view: View,
  dx: number,
  dy: number,
  viewport: Size = BOARD,
): View {
  return bounded(
    { scale: view.scale, x: view.x + dx, y: view.y + dy },
    viewport,
  );
}

export function centerView(
  node: Box,
  scale: number,
  viewport: Size = BOARD,
): View {
  const zoom = scale * fitOf(viewport);
  return bounded(
    {
      scale,
      x: viewport.width / 2 - (node.x + node.width / 2) * zoom,
      y: viewport.height / 2 - (node.y + node.height / 2) * zoom,
    },
    viewport,
  );
}
