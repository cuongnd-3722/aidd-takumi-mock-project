"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AWARD_SLUGS, DEFAULT_AWARD_SLUG, resolveAwardSlug, type AwardSlug } from "@/lib/award-slug";

const READING_LINE_RATIO = 0.4;
const VIEWPORT_BAND = "-96px 0px -60% 0px";

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

const readHashSlug = () => resolveAwardSlug(window.location.hash);
const readServerSlug = () => DEFAULT_AWARD_SLUG;

export function useActiveAward(): {
  active: AwardSlug;
  select(slug: AwardSlug): void;
  reset(): void;
} {
  const hashSlug = useSyncExternalStore(subscribeToHash, readHashSlug, readServerSlug);
  const [inView, setInView] = useState<AwardSlug | null>(null);

  useEffect(() => {
    const followHash = () => setInView(null);
    window.addEventListener("hashchange", followHash);

    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        () => {
          const readingLine = window.innerHeight * READING_LINE_RATIO;
          let current: AwardSlug = DEFAULT_AWARD_SLUG;
          for (const slug of AWARD_SLUGS) {
            const section = document.getElementById(slug);
            if (section && section.getBoundingClientRect().top <= readingLine) {
              current = slug;
            }
          }
          setInView(current);
        },
        { rootMargin: VIEWPORT_BAND },
      );
      for (const slug of AWARD_SLUGS) {
        const section = document.getElementById(slug);
        if (section) {
          observer.observe(section);
        }
      }
    }

    return () => {
      window.removeEventListener("hashchange", followHash);
      observer?.disconnect();
    };
  }, []);

  const select = useCallback((slug: AwardSlug) => {
    window.history.replaceState(null, "", `#${slug}`);
    setInView(slug);
    document.getElementById(slug)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const reset = useCallback(() => {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setInView(DEFAULT_AWARD_SLUG);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return { active: inView ?? hashSlug, select, reset };
}
