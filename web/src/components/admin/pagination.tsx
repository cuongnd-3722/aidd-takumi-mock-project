import Link from "next/link";
import { pageWindow, toQuery } from "@/lib/admin";

type PaginationProps = {
  path: string;
  query: Record<string, string | number | null>;
  page: number;
  pages: number;
  labels: { nav: string; previous: string; next: string; page: string };
};

const ITEM =
  "flex h-10 min-w-10 items-center justify-center rounded px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ink";

export function Pagination({
  path,
  query,
  page,
  pages,
  labels,
}: PaginationProps) {
  if (pages <= 1) {
    return null;
  }
  const href = (target: number) =>
    `${path}${toQuery({ ...query, page: target })}`;
  return (
    <nav
      aria-label={labels.nav}
      className="mt-6 flex flex-wrap items-center justify-end gap-2"
    >
      {page > 1 ? (
        <Link
          href={href(page - 1)}
          className={`${ITEM} bg-white/60 hover:bg-white`}
        >
          {labels.previous}
        </Link>
      ) : null}
      {pageWindow(Math.min(page, pages), pages).map((target, index) =>
        target === null ? (
          <span key={`gap-${index}`} aria-hidden="true" className="px-1">
            …
          </span>
        ) : (
          <Link
            key={target}
            href={href(target)}
            aria-label={`${labels.page} ${target}`}
            aria-current={target === page ? "page" : undefined}
            className={`${ITEM} ${target === page ? "bg-ink text-gold" : "bg-white/60 hover:bg-white"}`}
          >
            {target}
          </Link>
        ),
      )}
      {page < pages ? (
        <Link
          href={href(page + 1)}
          className={`${ITEM} bg-white/60 hover:bg-white`}
        >
          {labels.next}
        </Link>
      ) : null}
    </nav>
  );
}
