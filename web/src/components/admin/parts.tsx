import type { ReactNode } from "react";

export const FIELD =
  "h-[52px] w-full rounded-lg border border-ink bg-white px-4 text-base text-ink placeholder:text-[#999] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
export const GOLD_BUTTON =
  "flex h-[52px] shrink-0 cursor-pointer items-center justify-center rounded bg-gold px-4 text-base font-medium whitespace-nowrap text-ink hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-disabled:cursor-not-allowed aria-disabled:opacity-50";
export const WHITE_BUTTON =
  "flex h-[52px] shrink-0 cursor-pointer items-center justify-center rounded border border-ink bg-white px-4 text-base font-medium whitespace-nowrap text-ink hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
export const DARK_BUTTON =
  "flex h-[52px] shrink-0 cursor-pointer items-center justify-center rounded border border-gold-line bg-[#1a1a1a] px-4 text-base font-medium whitespace-nowrap text-white hover:bg-[#2a2a2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

export function PageHead({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-4xl leading-[52px] sm:text-[45px]">{title}</h1>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </div>
  );
}

export function ExportLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} download className={GOLD_BUTTON}>
      {label}
    </a>
  );
}

export function DateRange({
  from,
  to,
  labels,
  form,
}: {
  from: string;
  to: string;
  labels: { from: string; to: string };
  form?: string;
}) {
  const input =
    "h-10 w-full min-w-0 flex-1 bg-transparent text-base text-ink focus-visible:outline-2 focus-visible:outline-ink";
  return (
    <div className="flex h-[52px] w-full items-center gap-2 rounded-lg border border-ink bg-white px-3 sm:w-auto">
      <input
        type="date"
        name="from"
        form={form}
        defaultValue={from}
        aria-label={labels.from}
        max={to || undefined}
        className={input}
      />
      <span aria-hidden="true" className="text-[#999]">
        →
      </span>
      <input
        type="date"
        name="to"
        form={form}
        defaultValue={to}
        aria-label={labels.to}
        min={from || undefined}
        className={input}
      />
    </div>
  );
}

export function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" strokeLinecap="round" />
    </svg>
  );
}

export function SearchBox({
  value,
  placeholder,
  label,
}: {
  value: string;
  placeholder: string;
  label: string;
}) {
  return (
    <div className="relative w-full sm:w-[360px]">
      <input
        type="search"
        name="q"
        defaultValue={value}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={100}
        className={`${FIELD} pr-12`}
      />
      <button
        type="submit"
        aria-label={label}
        className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-ink hover:bg-ink/10 focus-visible:outline-2 focus-visible:outline-ink"
      >
        <SearchIcon />
      </button>
    </div>
  );
}
