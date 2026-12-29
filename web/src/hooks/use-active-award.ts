"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AWARD_SLUGS, DEFAULT_AWARD_SLUG, resolveAwardSlug, type AwardSlug } from "@/lib/award-slug";

const READING_LINE_RATIO = 0.4;

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

const readHashSlug = () => resolveAwardSlug(window.location.hash);
const readServerSlug = () => DEFAULT_AWARD_SLUG;

export function useActiveAward(): {
  active: AwardSlug;
  select(slug: AwardSlug): void;
} {
  const hashSlug = useSyncExternalStore(subscribeToHash, readHashSlug, readServerSlug);
  const [inView, setInView] = useState<AwardSlug | null>(null);

  useEffect(() => {
    const followHash = () => setInView(null);
    window.addEventListener("hashchange", followHash);

    let frame = 0;
    const followScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const readingLine = window.innerHeight * READING_LINE_RATIO;
        let current: AwardSlug = DEFAULT_AWARD_SLUG;
        for (const slug of AWARD_SLUGS) {
          const section = document.getElementById(slug);
          if (section && section.getBoundingClientRect().top <= readingLine) {
            current = slug;
          }
        }
        setInView(current);
      });
    };
    window.addEventListener("scroll", followScroll, { passive: true });
    if (window.scrollY > 0) {
      followScroll();
    }

    return () => {
      window.removeEventListener("hashchange", followHash);
      window.removeEventListener("scroll", followScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const select = useCallback((slug: AwardSlug) => {
    window.history.replaceState(null, "", `#${slug}`);
    setInView(slug);
    document.getElementById(slug)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return { active: inView ?? hashSlug, select };
}
