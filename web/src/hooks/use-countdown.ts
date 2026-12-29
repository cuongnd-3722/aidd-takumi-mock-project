"use client";

import { useEffect, useState } from "react";
import { getCountdown, type Countdown } from "@/lib/countdown";

const TICK_MS = 1000;

const isSame = (a: Countdown, b: Countdown) =>
  a.days === b.days && a.hours === b.hours && a.minutes === b.minutes && a.isPast === b.isPast;

export function useCountdown(targetIso?: string, initialNowMs?: number): Countdown {
  const [countdown, setCountdown] = useState(() =>
    getCountdown(targetIso, new Date(initialNowMs ?? Date.now())),
  );

  useEffect(() => {
    const tick = () => {
      const next = getCountdown(targetIso, new Date());
      setCountdown((previous) => (isSame(previous, next) ? previous : next));
    };
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [targetIso]);

  return countdown;
}
