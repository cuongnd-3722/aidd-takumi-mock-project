"use client";

import { useRouter } from "next/navigation";
import { loadProfileKudosAction } from "@/app/(protected)/kudos/actions";
import { KudoList } from "@/components/kudos/board/kudo-list";
import { boardHref } from "@/lib/kudos-board";
import type { ProfileTab } from "@/lib/profile";
import type { FeedPage } from "@/server/kudos";

type ProfileKudosProps = {
  initial: FeedPage;
  tab: ProfileTab;
  profileId: string;
  emptyText?: string;
};

export function ProfileKudos({
  initial,
  tab,
  profileId,
  emptyText,
}: ProfileKudosProps) {
  const router = useRouter();
  return (
    <KudoList
      initial={initial}
      editable={tab === "sent"}
      emptyText={emptyText}
      load={(cursor) => loadProfileKudosAction(tab, profileId, cursor)}
      onPickHashtag={(id) =>
        router.push(boardHref({ hashtagId: id, departmentId: null }))
      }
    />
  );
}
