import Form from "next/form";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AutoSubmitSelect } from "@/components/admin/auto-submit-select";
import { DataTable, type Column } from "@/components/admin/data-table";
import { Pagination } from "@/components/admin/pagination";
import {
  ExportLink,
  FIELD,
  PageHead,
  SearchBox,
} from "@/components/admin/parts";
import { RoleMenu } from "@/components/admin/role-menu";
import {
  ADMIN_PAGE_SIZE,
  formatMoment,
  pageCount,
  parseUserFilters,
  ROLES,
  toQuery,
  type AdminUser,
} from "@/lib/admin";
import { getAdminUsers, getUnits } from "@/server/admin";
import { getCurrentProfile } from "@/server/session";

const LEVELS = [0, 1, 2, 3];

function Moment({ iso }: { iso: string | null }) {
  const [day, time] = formatMoment(iso).split(" - ");
  return iso ? (
    <>
      <span className="block whitespace-nowrap">{day}</span>
      <span className="block">{time}</span>
    </>
  ) : (
    <span aria-hidden="true">–</span>
  );
}

export default async function AdminUsersPage({
  searchParams,
}: PageProps<"/admin/users">) {
  const filters = parseUserFilters(await searchParams);
  const first = (filters.page - 1) * ADMIN_PAGE_SIZE;
  const [t, users, units, me] = await Promise.all([
    getTranslations("admin"),
    getAdminUsers(filters, ADMIN_PAGE_SIZE, first),
    getUnits(),
    getCurrentProfile(),
  ]);
  const query = {
    unit: filters.unit,
    level: filters.level,
    role: filters.role,
    q: filters.search,
  };
  if (filters.page > 1 && users.items.length === 0) {
    redirect(`/admin/users${toQuery(query)}`);
  }
  const number = "text-center tabular-nums";
  const columns: Column<AdminUser>[] = [
    {
      key: "no",
      header: t("users.id"),
      className: "w-12",
      cell: (_, index) => first + index + 1,
    },
    {
      key: "user",
      header: t("users.user"),
      className: "w-36",
      cell: (row) => <span className="break-words">{row.name}</span>,
    },
    {
      key: "email",
      header: t("users.email"),
      className: "w-44",
      cell: (row) => <span className="break-all">{row.email}</span>,
    },
    {
      key: "unit",
      header: t("users.unit"),
      className: "w-28",
      cell: (row) => row.unit ?? "–",
    },
    {
      key: "sent",
      header: t("users.sent"),
      className: number,
      cell: (row) => row.sent,
    },
    {
      key: "received",
      header: t("users.received"),
      className: number,
      cell: (row) => row.received,
    },
    {
      key: "hearts",
      header: t("users.hearts"),
      className: number,
      cell: (row) => <span className="text-[#ff6b5e]">{row.heartPoints}</span>,
    },
    {
      key: "level",
      header: t("users.level"),
      className: number,
      cell: (row) => row.level,
    },
    {
      key: "badges",
      header: t("users.badges"),
      className: number,
      cell: (row) => row.badges,
    },
    {
      key: "six",
      header: t("users.sixBadges"),
      className: "text-center",
      cell: (row) => <Moment iso={row.sixBadgesAt} />,
    },
    {
      key: "login",
      header: t("users.lastLogin"),
      className: "text-center",
      cell: (row) => <Moment iso={row.lastLoginAt} />,
    },
    {
      key: "role",
      header: t("users.role"),
      className: "text-center",
      cell: (row) => <span data-testid="role">{t(`users.${row.role}`)}</span>,
    },
    {
      key: "actions",
      header: t("actions"),
      className: "w-20 text-center",
      cell: (row) =>
        row.id === me.id ? null : (
          <RoleMenu id={row.id} name={row.name} role={row.role} />
        ),
    },
  ];
  const label = "flex flex-col gap-1 text-base leading-6";

  return (
    <>
      <PageHead title={t("users.title")}>
        <ExportLink
          href={`/admin/export/users${toQuery(query)}`}
          label={t("export")}
        />
      </PageHead>
      <Form
        key={toQuery(query)}
        action="/admin/users"
        className="mt-4 flex flex-wrap items-end gap-4"
      >
        <label className={`${label} w-full sm:w-[260px]`}>
          {t("users.unit")}
          <AutoSubmitSelect
            name="unit"
            defaultValue={filters.unit ?? ""}
            className={FIELD}
          >
            <option value="">{t("users.unitHint")}</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.code}
              </option>
            ))}
          </AutoSubmitSelect>
        </label>
        <label className={`${label} w-full sm:w-[140px]`}>
          {t("users.level")}
          <AutoSubmitSelect
            name="level"
            defaultValue={filters.level ?? ""}
            className={FIELD}
          >
            <option value="">{t("users.levelHint")}</option>
            {LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </AutoSubmitSelect>
        </label>
        <label className={`${label} w-full sm:w-[140px]`}>
          {t("users.role")}
          <AutoSubmitSelect
            name="role"
            defaultValue={filters.role ?? ""}
            className={FIELD}
          >
            <option value="">{t("users.roleHint")}</option>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {t(`users.${role}`)}
              </option>
            ))}
          </AutoSubmitSelect>
        </label>
        <div className="w-full sm:ml-auto sm:w-auto">
          <SearchBox
            value={filters.search}
            placeholder={t("users.searchHint")}
            label={t("search")}
          />
        </div>
      </Form>
      <div className="mt-4">
        <DataTable
          caption={t("users.title")}
          columns={columns}
          rows={users.items}
          rowKey={(row) => row.id}
          empty={t("empty")}
          minWidth={1240}
        />
      </div>
      <Pagination
        path="/admin/users"
        query={query}
        page={filters.page}
        pages={pageCount(users.total, ADMIN_PAGE_SIZE)}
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
