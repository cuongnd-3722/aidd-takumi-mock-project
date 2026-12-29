import { BADGES, type Badge } from "./profile";

export type BoxResult = { badge: Badge; gift: boolean; unopened: number };
export type BoxPhase = "idle" | "opening" | "result" | "gift" | "prize";
export type BoxState = {
  phase: BoxPhase;
  unopened: number;
  result: BoxResult | null;
  failed: boolean;
  giftReady: boolean;
};
export type BoxEvent =
  | { type: "open" }
  | { type: "opened"; result: BoxResult }
  | { type: "failed"; empty: boolean }
  | { type: "gift" }
  | { type: "prize" }
  | { type: "reopen"; unopened: number };

export function ownedBadges(rows: { slug: string }[]): Badge[] {
  const have = new Set(rows.map((row) => row.slug));
  return BADGES.filter((badge) => have.has(badge));
}

export function parseBoxResult(row: unknown): BoxResult | null {
  if (typeof row !== "object" || row === null) {
    return null;
  }
  const { badge, gift, unopened } = row as Record<string, unknown>;
  const known = BADGES.find((candidate) => candidate === badge);
  if (
    !known ||
    typeof gift !== "boolean" ||
    typeof unopened !== "number" ||
    !Number.isInteger(unopened) ||
    unopened < 0
  ) {
    return null;
  }
  return { badge: known, gift, unopened };
}

export function formatBoxCount(count: number): string {
  const whole = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  return String(whole).padStart(2, "0");
}

export function initialBox(unopened: number): BoxState {
  return {
    phase: "idle",
    unopened: Math.max(0, unopened),
    result: null,
    failed: false,
    giftReady: false,
  };
}

export function canOpen(state: BoxState): boolean {
  return (
    state.unopened > 0 && (state.phase === "idle" || state.phase === "result")
  );
}

export function boxReducer(state: BoxState, event: BoxEvent): BoxState {
  if (event.type === "open") {
    return canOpen(state)
      ? { ...state, phase: "opening", failed: false }
      : state;
  }
  if (event.type === "gift") {
    return state.giftReady && state.phase === "result"
      ? { ...state, phase: "gift" }
      : state;
  }
  if (event.type === "prize") {
    return state.phase === "gift"
      ? { ...state, phase: "prize", giftReady: false }
      : state;
  }
  if (event.type === "reopen") {
    const waiting =
      state.phase === "opening" ||
      (state.giftReady && (state.phase === "result" || state.phase === "gift"));
    return waiting ? state : initialBox(event.unopened);
  }
  if (state.phase !== "opening") {
    return state;
  }
  if (event.type === "opened") {
    return {
      phase: "result",
      unopened: event.result.unopened,
      result: event.result,
      failed: false,
      giftReady: state.giftReady || event.result.gift,
    };
  }
  return {
    ...state,
    phase: state.result ? "result" : "idle",
    failed: true,
    unopened: event.empty ? 0 : state.unopened,
  };
}
