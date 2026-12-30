"use client";

import { useTranslations } from "next-intl";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { Icon } from "./icon";
import { ToastRegion } from "./toast";

type ModalProps = {
  open: boolean;
  onClose(): void;
  title: string;
  variant?: "center" | "side";
  tone?: "dark" | "light";
  hideClose?: boolean;
  compact?: boolean;
  labelledBy?: string;
  children: ReactNode;
};

const SHAPE = {
  center:
    "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-[752px] rounded-3xl",
  side: "my-0 mr-0 ml-auto h-dvh max-h-dvh w-full max-w-[553px]",
};

const TONE = {
  dark: "border border-gold-line bg-panel text-white",
  light: "bg-[#fff8e1] text-ink",
};

const TITLE = {
  center: "text-2xl leading-8 sm:text-[32px] sm:leading-10",
  side: "text-[32px] leading-10 sm:text-[45px] sm:leading-[52px]",
};

export function Modal({
  open,
  onClose,
  title,
  variant = "center",
  tone = "dark",
  hideClose = false,
  compact = false,
  labelledBy,
  children,
}: ModalProps) {
  const t = useTranslations("common");
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutside = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy ?? titleId}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) {
          return;
        }
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        if (
          open &&
          event.target === event.currentTarget &&
          !event.currentTarget.open
        ) {
          onClose();
        }
      }}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === ref.current;
      }}
      onClick={(event) => {
        if (event.target === ref.current && pressedOutside.current) {
          onClose();
        }
      }}
      className={`${SHAPE[variant]} ${compact ? "max-w-[560px] border-0" : ""} ${TONE[tone]} flex-col overflow-hidden backdrop:bg-ink/80 open:flex`}
    >
      {labelledBy ? null : (
        <header className="flex items-start justify-between gap-4 px-6 pt-6 sm:px-10 sm:pt-10">
          <h2
            id={titleId}
            className={`${compact ? "text-2xl leading-8 font-normal text-white" : `${TITLE[variant]} font-bold ${tone === "light" ? "text-ink" : "text-gold"}`} ${hideClose && variant === "center" ? "w-full text-center" : ""}`}
          >
            {title}
          </h2>
          {hideClose ? null : (
            <button
              type="button"
              aria-label={t("close")}
              onClick={onClose}
              className={`flex size-10 shrink-0 cursor-pointer items-center justify-center rounded focus-visible:outline-2 ${tone === "light" ? "hover:bg-ink/10 focus-visible:outline-ink" : "hover:bg-gold/10 focus-visible:outline-gold"}`}
            >
              <Icon src="/assets/home/icon-close.svg" />
            </button>
          )}
        </header>
      )}
      <div
        className={`min-h-0 flex-1 overflow-y-auto px-6 pb-6 sm:px-10 sm:pb-10 ${labelledBy ? "pt-6 sm:pt-10" : "pt-6"}`}
      >
        {children}
      </div>
      {open ? <ToastRegion inDialog /> : null}
    </dialog>
  );
}

export function SidePanel(props: Omit<ModalProps, "variant">) {
  return <Modal {...props} variant="side" />;
}
