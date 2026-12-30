"use client";

import { useTranslations } from "next-intl";
import { useId, useState, useTransition, type FormEvent } from "react";
import { saveCampaignAction } from "@/app/(protected)/admin/actions";
import {
  checkCampaign,
  fromLocalInput,
  localInputValue,
  type Campaign,
  type CampaignError,
} from "@/lib/admin";
import { DARK_BUTTON, FIELD, GOLD_BUTTON } from "./parts";

const Mark = () => (
  <span aria-hidden="true" className="ml-1 text-danger">
    *
  </span>
);

export function CampaignForm({
  campaign,
  onDone,
  onCancel,
}: {
  campaign?: Campaign;
  onDone(): void;
  onCancel(): void;
}) {
  const t = useTranslations("admin");
  const errorId = useId();
  const [error, setError] = useState<CampaignError | null>(null);
  const [pending, start] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) {
      return;
    }
    const data = new FormData(event.currentTarget);
    const input = {
      name: String(data.get("name") ?? ""),
      startsAt: fromLocalInput(String(data.get("startsAt") ?? "")) ?? "",
      endsAt: fromLocalInput(String(data.get("endsAt") ?? "")) ?? "",
    };
    const problem = checkCampaign(input);
    if (problem) {
      setError(problem);
      return;
    }
    start(async () => {
      const result = await saveCampaignAction(campaign?.id ?? null, input);
      if (result.ok) {
        onDone();
      } else {
        setError(result.error);
      }
    });
  };

  const label = "flex flex-col gap-2 text-base leading-6 text-white";
  return (
    <form
      noValidate
      onSubmit={submit}
      aria-describedby={error ? errorId : undefined}
      className="flex flex-col gap-6 text-left"
    >
      <label className={label}>
        <span>
          {t("settings.name")}
          <Mark />
        </span>
        <input
          name="name"
          defaultValue={campaign?.name ?? ""}
          maxLength={100}
          aria-required="true"
          autoComplete="off"
          className={FIELD}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          <span>
            {t("settings.start")}
            <Mark />
          </span>
          <input
            type="datetime-local"
            name="startsAt"
            defaultValue={campaign ? localInputValue(campaign.startsAt) : ""}
            aria-required="true"
            className={FIELD}
          />
        </label>
        <label className={label}>
          <span>
            {t("settings.end")}
            <Mark />
          </span>
          <input
            type="datetime-local"
            name="endsAt"
            defaultValue={campaign ? localInputValue(campaign.endsAt) : ""}
            aria-required="true"
            className={FIELD}
          />
        </label>
      </div>
      <p className="text-sm text-white/70">{t("settings.timezone")}</p>
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-sm font-medium text-[#ff8a80]"
        >
          {t(`settings.errors.${error}`)}
        </p>
      ) : null}
      <div className="flex gap-6">
        <button type="button" onClick={onCancel} className={DARK_BUTTON}>
          {t("cancel")}
        </button>
        <button
          type="submit"
          aria-disabled={pending || undefined}
          className={`${GOLD_BUTTON} flex-1`}
        >
          {campaign ? t("settings.save") : t("settings.add")}
        </button>
      </div>
    </form>
  );
}
