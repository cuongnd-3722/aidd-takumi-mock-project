"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setKudoStatusAction } from "@/app/(protected)/admin/actions";
import { useToast } from "@/hooks/use-toast";
import type { KudoStatus } from "@/lib/admin";
import { ConfirmDialog } from "./confirm-dialog";

export function SpamButton({
  id,
  title,
  status,
}: {
  id: string;
  title: string;
  status: KudoStatus;
}) {
  const t = useTranslations("admin");
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const next: KudoStatus = status === "public" ? "spam" : "public";
  const label = next === "spam" ? t("review.markSpam") : t("review.unSpam");

  return (
    <>
      <button
        type="button"
        aria-label={t("labelFor", { label, name: title })}
        onClick={() => setOpen(true)}
        className="h-8 cursor-pointer rounded bg-[#1a1a1a] px-3 text-xs font-medium whitespace-nowrap text-white hover:bg-[#333] focus-visible:outline-2 focus-visible:outline-gold"
      >
        {label}
      </button>
      <ConfirmDialog
        open={open}
        title={label}
        confirm={label}
        cancel={t("cancel")}
        pending={pending}
        onClose={() => setOpen(false)}
        onConfirm={() =>
          start(async () => {
            const result = await setKudoStatusAction(id, next);
            if (!result.ok) {
              toast.show(t("failed"));
            }
            setOpen(false);
          })
        }
      >
        <p>
          {next === "spam"
            ? t("review.confirmSpam")
            : t("review.confirmUnSpam")}
        </p>
        <p className="mt-2 font-bold break-words text-gold">{title}</p>
      </ConfirmDialog>
    </>
  );
}
