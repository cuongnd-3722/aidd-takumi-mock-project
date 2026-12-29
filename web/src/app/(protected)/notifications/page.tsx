import type { Metadata } from "next";
import Image from "next/image";
import { NoticeBoard } from "@/components/notifications/notice-board";
import { getNotices } from "@/server/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const initial = await getNotices(null);
  return (
    <main id="main" className="relative pt-40 pb-24 lg:pt-48">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[520px] overflow-hidden"
      >
        <Image
          src="/assets/home/keyvisual.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/20 to-ink" />
      </div>
      <div className="page-gutter">
        <NoticeBoard key={initial.items[0]?.id ?? 0} initial={initial} />
      </div>
    </main>
  );
}
