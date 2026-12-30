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

const SIZE = {
  md: {
    box: "h-[62px] w-[38px] sm:h-[82px] sm:w-[51px]",
    glyph: "h-[46px] w-[29px] sm:h-[63px] sm:w-10",
    digits: "gap-2.5 sm:gap-3.5",
    units: "gap-4 sm:gap-10",
    label: "text-lg leading-8 sm:text-2xl",
    title: "text-2xl leading-8",
    root: "gap-4",
  },
  lg: {
    box: "h-[70px] w-11 sm:h-[98px] sm:w-[61px] lg:h-[123px] lg:w-[77px]",
    glyph: "h-[52px] w-[33px] sm:h-[74px] sm:w-[47px] lg:h-[94px] lg:w-[60px]",
    digits: "gap-2 sm:gap-4 lg:gap-[21px]",
    units: "gap-4 sm:gap-10 lg:gap-[60px]",
    label:
      "text-base leading-6 sm:text-2xl sm:leading-8 lg:text-4xl lg:leading-[48px]",
    title: "text-2xl leading-8 sm:text-4xl sm:leading-[48px]",
    root: "items-center gap-6",
  },
};

type Size = keyof typeof SIZE;

function Digit({ value, size }: { value: string; size: Size }) {
  const lit = SEGMENTS[value] ?? "";
  return (
    <span
      className={`flex ${SIZE[size].box} items-center justify-center rounded-lg border border-gold/30 bg-linear-to-b from-white/30 to-white/10 backdrop-blur-lg`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 40 63"
        className={`${SIZE[size].glyph} fill-white`}
      >
        {Object.entries(SEGMENT_PATHS).map(([segment, d]) => (
          <path
            key={segment}
            d={d}
            opacity={lit.includes(segment) ? 1 : 0.08}
          />
        ))}
      </svg>
    </span>
  );
}

type CountdownProps = {
  targetIso?: string;
  initialNowMs: number;
  labels: { comingSoon: string; days: string; hours: string; minutes: string };
  size?: Size;
  heading?: boolean;
};

export function Countdown({
  targetIso,
  initialNowMs,
  labels,
  size = "md",
  heading = false,
}: CountdownProps) {
  const Title = heading ? "h1" : "p";
  const look = SIZE[size];
  const countdown = useCountdown(targetIso, initialNowMs);
  const units = [
    { key: "days", value: countdown.days, label: labels.days },
    { key: "hours", value: countdown.hours, label: labels.hours },
    { key: "minutes", value: countdown.minutes, label: labels.minutes },
  ];

  return (
    <div className={`flex flex-col ${look.root}`}>
      {countdown.isPast && !heading ? null : (
        <Title className={`${look.title} font-bold`}>{labels.comingSoon}</Title>
      )}
      <div className={`flex ${look.units}`}>
        {units.map((unit) => (
          <div key={unit.key} className="flex flex-col gap-3.5">
            <div className={`flex ${look.digits}`}>
              <span data-testid={`countdown-${unit.key}`} className="sr-only">
                {unit.value}
              </span>
              {unit.value.split("").map((digit, index) => (
                <Digit key={index} value={digit} size={size} />
              ))}
            </div>
            <p className={`${look.label} font-bold`}>{unit.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
