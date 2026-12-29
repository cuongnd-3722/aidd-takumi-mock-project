"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef, type Dispatch } from "react";
import { openSecretBoxAction } from "@/app/(protected)/kudos/actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { BADGE_NAMES } from "@/lib/profile";
import {
  canOpen,
  formatBoxCount,
  type BoxEvent,
  type BoxState,
} from "@/lib/secret-box";

const OPENING_MS = 1200;
const IMAGE = {
  idle: "box-idle",
  ready: "box-glow",
  open: "box-open",
} as const;
const ON_TOP =
  "absolute top-[8.5%] left-[39.5%] aspect-square w-[42%] rounded-full";

type SecretBoxModalProps = {
  open: boolean;
  onClose(): void;
  state: BoxState;
  dispatch: Dispatch<BoxEvent>;
};

export function SecretBoxModal({
  open,
  onClose,
  state,
  dispatch,
}: SecretBoxModalProps) {
  const t = useTranslations("kudos.box");
  const busy = useRef(false);
  const box = useRef<HTMLButtonElement>(null);
  const { phase, result } = state;
  const prize = phase === "gift" || phase === "prize";
  const ready = phase === "gift" || canOpen(state);
  const revealed = phase === "result" && result !== null;
  const shown =
    phase === "prize" || revealed
      ? IMAGE.open
      : ready
        ? IMAGE.ready
        : IMAGE.idle;

  const openBox = () => {
    if (busy.current || !canOpen(state)) {
      return;
    }
    busy.current = true;
    dispatch({ type: "open" });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = new Promise((resolve) =>
      setTimeout(resolve, calm ? 0 : OPENING_MS),
    );
    Promise.all([
      openSecretBoxAction().catch(() => ({
        ok: false as const,
        error: "unknown" as const,
      })),
      wait,
    ]).then(([outcome]) => {
      busy.current = false;
      dispatch(
        outcome.ok
          ? { type: "opened", result: outcome.result }
          : { type: "failed", empty: outcome.error === "empty" },
      );
    });
  };

  const press = () => {
    if (phase === "gift") {
      dispatch({ type: "prize" });
    } else {
      openBox();
    }
  };

  const claim = () => {
    dispatch({ type: "gift" });
    box.current?.focus();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t(prize ? "giftTitle" : "title")}
    >
      <div className="flex flex-col items-center gap-5 text-center">
        <p
          className={`text-sm leading-5 font-bold tracking-[0.4px] ${ready ? "" : "invisible"}`}
        >
          {t("hint")}
        </p>
        <button
          ref={box}
          type="button"
          aria-label={t(prize ? "openGift" : "open")}
          aria-disabled={!ready}
          onClick={press}
          className="relative aspect-square w-full max-w-[557px] cursor-pointer overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-gold aria-disabled:cursor-default"
        >
          <Image
            src={`/assets/secret-box/${shown}.webp`}
            alt=""
            fill
            sizes="(min-width: 640px) 557px, 90vw"
            className={`object-cover ${phase === "opening" ? "motion-safe:animate-[box-shake_0.4s_ease-in-out_infinite]" : ""}`}
          />
          {revealed ? (
            <Image
              src={`/assets/kudos/badge-${result.badge}.webp`}
              alt=""
              width={234}
              height={234}
              className={`${ON_TOP} border-2 border-gold object-cover`}
            />
          ) : null}
          {phase === "prize" ? (
            <span
              aria-hidden="true"
              className={`${ON_TOP} flex items-center justify-center border-2 border-gold bg-ink text-gold`}
            >
              <svg
                viewBox="0 0 24 24"
                className="size-1/2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.500"
              >
                <path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.500-3-5-3.500-5-1.500S9 7 12 7zm0 0c1.500-3 5-3.500 5-1.500S15 7 12 7z" />
              </svg>
            </span>
          ) : null}
        </button>
        <p
          role="status"
          data-testid="box-status"
          className="flex min-h-14 flex-col text-base leading-6 font-bold"
        >
          {phase === "opening" ? (
            <span className="text-[#999]">{t("opening")}</span>
          ) : null}
          {revealed ? (
            <>
              <span>{t("success")}</span>
              <span
                data-testid="box-badge"
                className="text-[22px] leading-7 text-gold"
              >
                {BADGE_NAMES[result.badge]}
              </span>
              {state.giftReady ? (
                <span className="mt-3 text-gold">{t("collected")}</span>
              ) : null}
            </>
          ) : null}
          {phase === "prize" ? (
            <>
              <span className="text-[22px] leading-7 text-gold">
                {t("prize")}
              </span>
              <span className="text-[#999]">{t("prizeNote")}</span>
            </>
          ) : null}
          {state.failed && phase !== "opening" ? (
            <span className="text-danger">
              {t(state.unopened > 0 ? "failed" : "empty")}
            </span>
          ) : null}
        </p>
        {revealed && state.giftReady ? (
          <Button onClick={claim}>{t("claim")}</Button>
        ) : null}
        {prize ? null : (
          <p className="flex w-full items-center justify-center gap-2 border-t border-line pt-5 text-sm leading-5 font-bold tracking-[0.4px]">
            {t("unopened")}
            <span
              data-testid="box-count"
              className="text-[28px] leading-9 text-gold"
            >
              {formatBoxCount(state.unopened)}
            </span>
          </p>
        )}
      </div>
    </Modal>
  );
}
