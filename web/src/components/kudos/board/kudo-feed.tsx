"use client";

import { loadFeedPageAction } from "@/app/(protected)/kudos/actions";
import type { BoardFilters } from "@/lib/kudos-board";
import type { FeedPage } from "@/server/kudos";
import { useBoardFilters } from "./board-filters";
import { KudoList } from "./kudo-list";

export function KudoFeed({
  initial,
  filters,
}: {
  initial: FeedPage;
  filters: BoardFilters;
}) {
  const setFilter = useBoardFilters(filters);
  return (
    <KudoList
      initial={initial}
      load={(cursor) => loadFeedPageAction(filters, cursor)}
      onPickHashtag={(id) => setFilter("hashtagId", id)}
    />
  );
}
