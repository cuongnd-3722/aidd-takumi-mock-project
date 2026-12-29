"use client";

import { Icon } from "@/components/ui/icon";
import { useActiveAward } from "@/hooks/use-active-award";
import type { AwardSlug } from "@/lib/award-slug";

type AwardNavProps = { label: string; items: { slug: AwardSlug; label: string }[] };

export function AwardNav({ label, items }: AwardNavProps) {
  const { active, select } = useActiveAward();

  return (
    <nav aria-label={label} className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-4 lg:overflow-visible">
      {items.map((item) => {
        const isActive = item.slug === active;
        return (
          <a
            key={item.slug}
            href={`#${item.slug}`}
            aria-current={isActive ? "true" : undefined}
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
              }
              event.preventDefault();
              select(item.slug);
            }}
            className={`flex min-h-14 w-fit shrink-0 items-center gap-1 border-b px-4 py-4 text-sm leading-5 font-bold tracking-[0.25px] focus-visible:outline-2 focus-visible:outline-gold lg:max-w-[178px] ${isActive ? "border-gold text-gold text-glow" : "rounded border-transparent hover:bg-gold/10"}`}
          >
            <Icon src="/assets/awards/icon-target.svg" />
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
