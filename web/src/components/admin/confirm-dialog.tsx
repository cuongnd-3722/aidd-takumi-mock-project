"use client";

import type { ReactNode } from "react";
import { Modal } from "@/components/ui/modal";
import { DARK_BUTTON, GOLD_BUTTON } from "./parts";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  confirm: string;
  cancel: string;
  pending: boolean;
  onConfirm(): void;
  onClose(): void;
  children: ReactNode;
};

export function ConfirmDialog({
  open,
  title,
  confirm,
  cancel,
  pending,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} hideClose compact>
      {open ? (
        <div className="flex flex-col gap-8 text-left whitespace-normal">
          <div className="text-center text-base leading-6 text-white">
            {children}
          </div>
          <div className="flex gap-6">
            <button type="button" onClick={onClose} className={DARK_BUTTON}>
              {cancel}
            </button>
            <button
              type="button"
              aria-disabled={pending || undefined}
              onClick={() => {
                if (!pending) {
                  onConfirm();
                }
              }}
              className={`${GOLD_BUTTON} flex-1`}
            >
              {confirm}
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
