"use client";

import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { setUserRoleAction } from "@/app/(protected)/admin/actions";
import { useToast } from "@/hooks/use-toast";
import type { Role } from "@/lib/admin";
import { RowMenu } from "./row-menu";

export function RoleMenu({
  id,
  name,
  role,
}: {
  id: string;
  name: string;
  role: Role;
}) {
  const t = useTranslations("admin");
  const toast = useToast();
  const [pending, start] = useTransition();
  const next: Role = role === "admin" ? "user" : "admin";

  return (
    <RowMenu
      label={t("labelFor", { label: t("actions"), name })}
      disabled={pending}
      items={[
        {
          label: next === "admin" ? t("users.makeAdmin") : t("users.makeUser"),
          onSelect: () =>
            start(async () => {
              const result = await setUserRoleAction(id, next);
              if (!result.ok) {
                toast.show(t("failed"));
              }
            }),
        },
      ]}
    />
  );
}
