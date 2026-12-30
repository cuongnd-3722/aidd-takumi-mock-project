import Form from "next/form";
import { getTranslations } from "next-intl/server";
import { DataTable, type Column } from "@/components/admin/data-table";
import {
  DateRange,
  ExportLink,
  PageHead,
  WHITE_BUTTON,
} from "@/components/admin/parts";
import { parseKudoFilters, toQuery, type OverviewRow } from "@/lib/admin";
import { getOverview } from "@/server/admin";

export default async function AdminOverviewPage({
  searchParams,
}: PageProps<"/admin">) {
  const { from, to } = parseKudoFilters(await searchParams);
  const [t, rows] = await Promise.all([
    getTranslations("admin"),
    getOverview(from, to),
  ]);
  const number = "tabular-nums";
  const columns: Column<OverviewRow>[] = [
    {
      key: "no",
      header: t("overview.no"),
      className: "w-14",
      cell: (_, index) => index + 1,
    },
    { key: "unit", header: t("overview.unit"), cell: (row) => row.unit },
    {
      key: "members",
      header: t("overview.members"),
      className: number,
      cell: (row) => row.members,
    },
    {
      key: "sent",
      header: t("overview.sent"),
      className: number,
      cell: (row) => row.sent,
    },
    {
      key: "received",
      header: t("overview.received"),
      className: number,
      cell: (row) => row.received,
    },
    {
      key: "active",
      header: t("overview.active"),
      className: number,
      cell: (row) => row.active,
    },
    {
      key: "boxes",
      header: t("overview.boxes"),
      className: number,
      cell: (row) => row.boxes,
    },
  ];

  return (
    <>
      <PageHead title={t("overview.title")}>
        <Form action="/admin" className="flex flex-wrap items-center gap-4">
          <DateRange
            from={from}
            to={to}
            labels={{ from: t("startDate"), to: t("endDate") }}
          />
          <button type="submit" className={WHITE_BUTTON}>
            {t("apply")}
          </button>
        </Form>
        <ExportLink
          href={`/admin/export/overview${toQuery({ from, to })}`}
          label={t("export")}
        />
      </PageHead>
      <div className="mt-4">
        <DataTable
          caption={t("overview.title")}
          columns={columns}
          rows={rows}
          rowKey={(row) => row.unit}
          empty={t("empty")}
        />
      </div>
    </>
  );
}
