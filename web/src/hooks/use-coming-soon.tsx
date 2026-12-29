"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { useToast } from "./use-toast";

export function useComingSoon(): { show(): void } {
  const t = useTranslations("common");
  const { show: showToast } = useToast();
  const show = useCallback(() => showToast(t("comingSoon")), [showToast, t]);
  return { show };
}
