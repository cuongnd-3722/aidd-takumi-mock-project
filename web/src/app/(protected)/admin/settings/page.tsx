import { getTranslations } from "next-intl/server";
import {
  AddCampaignButton,
  CampaignActions,
} from "@/components/admin/campaign-actions";
import { DataTable, type Column } from "@/components/admin/data-table";
import { PageHead } from "@/components/admin/parts";
import { formatMoment, type Campaign } from "@/lib/admin";
import { getCampaigns } from "@/server/admin";

export default async function AdminSettingsPage() {
  const [t, campaigns] = await Promise.all([
    getTranslations("admin"),
    getCampaigns(),
  ]);
  const columns: Column<Campaign>[] = [
    {
      key: "no",
      header: t("settings.id"),
      className: "w-14",
      cell: (_, index) => index + 1,
    },
    {
      key: "name",
      header: t("settings.nameColumn"),
      cell: (row) => <span className="break-words">{row.name}</span>,
    },
    {
      key: "time",
      header: t("settings.time"),
      cell: (row) => (
        <span className="flex flex-wrap gap-x-10 gap-y-1 tabular-nums">
          <span className="whitespace-nowrap">
            {formatMoment(row.startsAt)}
          </span>
          <span className="whitespace-nowrap">{formatMoment(row.endsAt)}</span>
        </span>
      ),
    },
    {
      key: "actions",
      header: t("actions"),
      className: "w-24 text-center",
      cell: (row) =>
        row.past ? (
          <span className="text-xs text-white/60">{t("settings.ended")}</span>
        ) : (
          <CampaignActions campaign={row} />
        ),
    },
  ];

  return (
    <>
      <PageHead title={t("settings.title")}>
        <AddCampaignButton />
      </PageHead>
      <div className="mt-4">
        <DataTable
          caption={t("settings.title")}
          columns={columns}
          rows={campaigns}
          rowKey={(row) => row.id}
          empty={t("empty")}
          minWidth={720}
        />
      </div>
    </>
  );
}
