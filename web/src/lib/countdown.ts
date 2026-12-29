export type Countdown = { days: string; hours: string; minutes: string; isPast: boolean };

const PAST: Countdown = { days: "00", hours: "00", minutes: "00", isPast: true };
const ISO_8601 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const MS_PER_MINUTE = 60_000;

const pad = (value: number) => String(value).padStart(2, "0");

export function getCountdown(targetIso: string | undefined, now: Date): Countdown {
  if (!targetIso || !ISO_8601.test(targetIso)) {
    return PAST;
  }
  const remainingMs = new Date(targetIso).getTime() - now.getTime();
  if (Number.isNaN(remainingMs) || remainingMs <= 0) {
    return PAST;
  }
  const totalMinutes = Math.floor(remainingMs / MS_PER_MINUTE);
  return {
    days: pad(Math.floor(totalMinutes / 1440)),
    hours: pad(Math.floor((totalMinutes % 1440) / 60)),
    minutes: pad(totalMinutes % 60),
    isPast: false,
  };
}

export function currentTimeMs(): number {
  return Date.now();
}
