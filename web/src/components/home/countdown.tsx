"use client";

import { useCountdown } from "@/hooks/use-countdown";

const SEGMENTS: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abdeg",
  "3": "abcdg",
  "4": "bcfg",
  "5": "acdfg",
  "6": "acdefg",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
};

const SEGMENT_PATHS: Record<string, string> = {
  a: "M7 3h26l-5 5H12z",
  b: "M35 5v24l-2.5 2.5L28 27V10z",
  c: "M35 34v24l-7-5V36l4.5-4.5z",
  d: "M7 60h26l-5-5H12z",
  e: "M5 34v24l7-5V36l-4.5-4.5z",
  f: "M5 5v24l2.5 2.5L12 27V10z",
  g: "M9.5 31.5 12 29h16l2.5 2.5L28 34H12z",
};

function Digit({ value }: { value: string }) {
  const lit = SEGMENTS[value] ?? "";
  return (
    <span className="flex h-[62px] w-[38px] items-center sm:h-[82px] sm:w-[51px] justify-center rounded-lg border border-gold/30 bg-linear-to-b from-white/30 to-white/10 backdrop-blur-lg">
      <svg aria-hidden="true" viewBox="0 0 40 63" className="h-[46px] w-[29px] fill-white sm:h-[63px] sm:w-10">
        {Object.entries(SEGMENT_PATHS).map(([segment, d]) => (
          <path key={segment} d={d} opacity={lit.includes(segment) ? 1 : 0.08} />
        ))}
      </svg>
    </span>
  );
}

type CountdownProps = {
  targetIso?: string;
  initialNowMs: number;
  labels: { comingSoon: string; days: string; hours: string; minutes: string };
};

export function Countdown({ targetIso, initialNowMs, labels }: CountdownProps) {
  const countdown = useCountdown(targetIso, initialNowMs);
  const units = [
    { key: "days", value: countdown.days, label: labels.days },
    { key: "hours", value: countdown.hours, label: labels.hours },
    { key: "minutes", value: countdown.minutes, label: labels.minutes },
  ];

  return (
    <div className="flex flex-col gap-4">
      {countdown.isPast ? null : <p className="text-2xl leading-8 font-bold">{labels.comingSoon}</p>}
      <div className="flex gap-4 sm:gap-10">
        {units.map((unit) => (
          <div key={unit.key} className="flex flex-col gap-3.5">
            <div className="flex gap-2.5 sm:gap-3.5">
              <span data-testid={`countdown-${unit.key}`} className="sr-only">
                {unit.value}
              </span>
              {unit.value.split("").map((digit, index) => (
                <Digit key={index} value={digit} />
              ))}
            </div>
            <p className="text-lg leading-8 font-bold sm:text-2xl">{unit.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
