"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { deleteCampaignAction } from "@/app/(protected)/admin/actions";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/hooks/use-toast";
import type { Campaign } from "@/lib/admin";
import { CampaignForm } from "./campaign-form";
import { ConfirmDialog } from "./confirm-dialog";
import { GOLD_BUTTON } from "./parts";
import { RowMenu } from "./row-menu";

export function AddCampaignButton() {
  const t = useTranslations("admin");
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={GOLD_BUTTON}
      >
        {t("settings.add")}
      </button>
      <Modal
        open={open}
        onClose={close}
        title={t("settings.add")}
        hideClose
        compact
      >
        {open ? <CampaignForm onDone={close} onCancel={close} /> : null}
      </Modal>
    </>
  );
}

export function CampaignActions({ campaign }: { campaign: Campaign }) {
  const t = useTranslations("admin");
  const toast = useToast();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [pending, start] = useTransition();
  const close = () => setDialog(null);

  return (
    <>
      <RowMenu
        label={t("labelFor", { label: t("actions"), name: campaign.name })}
        items={[
          { label: t("settings.edit"), onSelect: () => setDialog("edit") },
          { label: t("settings.delete"), onSelect: () => setDialog("delete") },
        ]}
      />
      <Modal
        open={dialog === "edit"}
        onClose={close}
        title={t("settings.editTitle")}
        hideClose
      >
        {dialog === "edit" ? (
          <CampaignForm campaign={campaign} onDone={close} onCancel={close} />
        ) : null}
      </Modal>
      <ConfirmDialog
        open={dialog === "delete"}
        title={t("settings.deleteTitle")}
        confirm={t("settings.delete")}
        cancel={t("cancel")}
        pending={pending}
        onClose={close}
        onConfirm={() =>
          start(async () => {
            const result = await deleteCampaignAction(campaign.id);
            if (!result.ok) {
              toast.show(
                result.error === "past"
                  ? t("settings.errors.past")
                  : t("failed"),
              );
            }
            close();
          })
        }
      >
        <p className="break-words">
          {t("settings.confirmDelete", { name: campaign.name })}
        </p>
      </ConfirmDialog>
    </>
  );
}
