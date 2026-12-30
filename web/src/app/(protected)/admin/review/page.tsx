import Form from "next/form";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AutoSubmitSelect } from "@/components/admin/auto-submit-select";
import { DataTable, type Column } from "@/components/admin/data-table";
import { Pagination } from "@/components/admin/pagination";
import {
  DateRange,
  ExportLink,
  FIELD,
  PageHead,
  SearchBox,
  WHITE_BUTTON,
} from "@/components/admin/parts";
import { SpamButton } from "@/components/admin/spam-button";
import {
  ADMIN_PAGE_SIZE,
  KUDO_STATUSES,
  pageCount,
  parseKudoFilters,
  toQuery,
  type AdminKudo,
} from "@/lib/admin";
import { getAdminKudos } from "@/server/admin";

const FORM_ID = "review-filters";

export default async function AdminReviewPage({
  searchParams,
}: PageProps<"/admin/review">) {
  const filters = parseKudoFilters(await searchParams);
  const [t, kudos] = await Promise.all([
    getTranslations("admin"),
    getAdminKudos(
      filters,
      ADMIN_PAGE_SIZE,
      (filters.page - 1) * ADMIN_PAGE_SIZE,
    ),
  ]);
  const query = {
    sender: filters.sender,
    receiver: filters.receiver,
    status: filters.status,
    q: filters.search,
    from: filters.from,
    to: filters.to,
  };
  if (filters.page > 1 && kudos.items.length === 0) {
    redirect(`/admin/review${toQuery(query)}`);
  }
  const filterKey = toQuery(query);
  const first = (filters.page - 1) * ADMIN_PAGE_SIZE;
  const columns: Column<AdminKudo>[] = [
    {
      key: "no",
      header: t("review.id"),
      className: "w-14",
      cell: (_, index) => first + index + 1,
    },
    {
      key: "sender",
      header: t("review.sender"),
      className: "w-36",
      cell: (row) => (
        <>
          <span className="break-words">{row.senderName}</span>
          {row.nickname === null ? null : (
            <span className="mt-1 block text-xs text-white/70">
              {t("review.anonymousAs", { nickname: row.nickname })}
            </span>
          )}
        </>
      ),
    },
    {
      key: "receiver",
      header: t("review.receiver"),
      className: "w-36",
      cell: (row) => <span className="break-words">{row.recipientName}</span>,
    },
    {
      key: "content",
      header: t("review.content"),
      cell: (row) => (
        <>
          <p className="font-bold break-words">{row.title}</p>
          <p className="line-clamp-4 break-words whitespace-pre-line">
            {row.bodyText}
          </p>
        </>
      ),
    },
    {
      key: "hashtag",
      header: t("review.hashtag"),
      className: "w-40",
      cell: (row) => (
        <ul className="flex flex-col gap-1 text-xs">
          {row.hashtags.map((tag) => (
            <li key={tag} className="truncate">
              #{tag}
            </li>
          ))}
        </ul>
      ),
    },
    {
      key: "heart",
      header: t("review.heart"),
      className: "w-20 text-right tabular-nums",
      cell: (row) => row.heartPoints.toLocaleString("vi-VN"),
    },
    {
      key: "status",
      header: t("review.status"),
      className: "w-24",
      cell: (row) => (
        <span
          data-testid="status"
          className={`inline-flex h-9 items-center rounded border px-3 ${row.status === "spam" ? "border-[#ff8a80] text-[#ff8a80]" : "border-[#4d9fff] text-[#4d9fff]"}`}
        >
          {t(`review.${row.status}`)}
        </span>
      ),
    },
    {
      key: "actions",
      header: t("actions"),
      className: "w-28",
      cell: (row) => (
        <SpamButton id={row.id} title={row.title} status={row.status} />
      ),
    },
  ];
  const label = "flex flex-col gap-1 text-base leading-6";

  return (
    <>
      <PageHead title={t("review.title")}>
        <DateRangeInForm
          key={filterKey}
          from={filters.from}
          to={filters.to}
          labels={{ from: t("startDate"), to: t("endDate") }}
        />
        <button type="submit" form={FORM_ID} className={WHITE_BUTTON}>
          {t("apply")}
        </button>
        <ExportLink
          href={`/admin/export/review${toQuery(query)}`}
          label={t("export")}
        />
      </PageHead>
      <Form
        key={filterKey}
        id={FORM_ID}
        action="/admin/review"
        className="mt-4 flex flex-wrap items-end gap-4"
      >
        <label className={`${label} w-full sm:w-[260px]`}>
          {t("review.sender")}
          <input
            name="sender"
            defaultValue={filters.sender}
            placeholder={t("review.senderHint")}
            maxLength={100}
            className={FIELD}
          />
        </label>
        <label className={`${label} w-full sm:w-[260px]`}>
          {t("review.receiver")}
          <input
            name="receiver"
            defaultValue={filters.receiver}
            placeholder={t("review.receiverHint")}
            maxLength={100}
            className={FIELD}
          />
        </label>
        <label className={`${label} w-full sm:w-[260px]`}>
          {t("review.status")}
          <AutoSubmitSelect
            name="status"
            defaultValue={filters.status ?? ""}
            className={FIELD}
          >
            <option value="">{t("review.statusHint")}</option>
            {KUDO_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(`review.${status}`)}
              </option>
            ))}
          </AutoSubmitSelect>
        </label>
        <div className="w-full sm:ml-auto sm:w-auto">
          <SearchBox
            value={filters.search}
            placeholder={t("review.searchHint")}
            label={t("search")}
          />
        </div>
      </Form>
      <div className="mt-4">
        <DataTable
          caption={t("review.title")}
          columns={columns}
          rows={kudos.items}
          rowKey={(row) => row.id}
          empty={t("empty")}
          minWidth={1180}
        />
      </div>
      <Pagination
        path="/admin/review"
        query={query}
        page={filters.page}
        pages={pageCount(kudos.total, ADMIN_PAGE_SIZE)}
        labels={{
          nav: t("pagination"),
          previous: t("previous"),
          next: t("next"),
          page: t("page"),
        }}
      />
    </>
  );
}

function DateRangeInForm(props: Parameters<typeof DateRange>[0]) {
  return <DateRange {...props} form={FORM_ID} />;
}
