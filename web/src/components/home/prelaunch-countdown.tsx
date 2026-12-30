"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ComponentProps, type ReactNode } from "react";
import { useCountdown } from "@/hooks/use-countdown";
import { Countdown } from "./countdown";

const LEAVE_AFTER_MS = 1500;
const RETRY_EVERY_MS = 3000;

export function PrelaunchCountdown(
  props: Pick<ComponentProps<typeof Countdown>, "initialNowMs" | "labels"> & {
    targetIso: string;
    children?: ReactNode;
  },
) {
  const router = useRouter();
  const { isPast } = useCountdown(props.targetIso, props.initialNowMs);

  useEffect(() => {
    if (!isPast) {
      return;
    }
    const leave = () => router.replace("/");
    const first = setTimeout(leave, LEAVE_AFTER_MS);
    const retry = setInterval(leave, RETRY_EVERY_MS);
    return () => {
      clearTimeout(first);
      clearInterval(retry);
    };
  }, [isPast, router]);

  const { children, ...countdown } = props;
  return (
    <div className="flex flex-col items-center gap-10">
      <Countdown {...countdown} size="lg" heading />
      {children}
    </div>
  );
}
