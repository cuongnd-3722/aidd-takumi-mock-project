import type { ReactNode } from "react";

export type Column<T> = {
  key: string;
  header: string;
  className?: string;
  cell(row: T, index: number): ReactNode;
};

type DataTableProps<T> = {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey(row: T): string | number;
  empty: string;
  minWidth?: number;
};

export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  empty,
  minWidth = 960,
}: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table
        className="w-full border-collapse text-left text-sm leading-5 text-white"
        style={{ minWidth }}
      >
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-ink">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`h-12 px-3 py-2 font-medium ${column.className ?? ""}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr className="bg-panel">
              <td
                colSpan={columns.length}
                className="h-24 px-3 text-center text-white/70"
              >
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr
                key={rowKey(row)}
                className="border-t border-line odd:bg-panel even:bg-[#0d1115]"
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-3 py-3 align-middle ${column.className ?? ""}`}
                  >
                    {column.cell(row, index)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
