type IconProps = { className?: string };

const BASE = { width: 24, height: 24, viewBox: "0 0 24 24", "aria-hidden": true, fill: "none", stroke: "currentColor", strokeWidth: 2 } as const;

export function PlusIcon({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function ChevronIcon({ className }: IconProps) {
  return (
    <svg {...BASE} stroke="none" fill="currentColor" className={className}>
      <path d="M7 10l5 5 5-5z" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...BASE} stroke="none" className={className}>
      <circle cx="12" cy="12" r="8" fill="#ffffff" />
      <path d="M8.5 12.2l2.4 2.4 4.6-4.9" stroke="#00101a" strokeWidth="2" fill="none" />
    </svg>
  );
}

export function SendIcon({ className }: IconProps) {
  return (
    <svg {...BASE} strokeLinejoin="round" className={className}>
      <path d="M4 5l17 7-17 7 3-7z M7 12h7" />
    </svg>
  );
}

export function ListIcon({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M10 6h11M10 12h11M10 18h11" />
      <path d="M3.5 4.5h1.5v3M3.5 7.5h3M3.5 10.5h2.5v1.5h-2.5v1.5h2.5M3.5 16.5h2.5v3h-2.5M4.5 18h1.5" strokeWidth="1.2" />
    </svg>
  );
}

export function LinkIcon({ className }: IconProps) {
  return (
    <svg {...BASE} strokeLinecap="round" className={className}>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </svg>
  );
}

export function QuoteIcon({ className }: IconProps) {
  return (
    <svg {...BASE} stroke="none" fill="currentColor" className={className}>
      <path d="M4 6h6v6c0 3-1.5 5-4.5 6l-1-1.8C6 15.500 7 14.500 7 13H4zM14 6h6v6c0 3-1.5 5-4.5 6l-1-1.800c1.500-.7 2.500-1.700 2.500-3.200h-3z" />
    </svg>
  );
}

export function SaveIcon({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" />
    </svg>
  );
}

export function PenIcon({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />
    </svg>
  );
}
