import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BoardProvider } from "@/components/kudos/board/board-provider";
import { KudoDetail } from "@/components/kudos/board/kudo-detail";
import { getKudo } from "@/server/kudos";
import { getCurrentProfile } from "@/server/session";

export const metadata: Metadata = { title: "Sun* Kudos" };

export default async function KudoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [kudo, me] = await Promise.all([getKudo(id), getCurrentProfile()]);
  if (!kudo) {
    notFound();
  }
  return (
    <main id="main" className="page-gutter flex justify-center pt-28 pb-24">
      <BoardProvider meId={me.id}>
        <article
          aria-labelledby="kudo-title"
          className="w-full max-w-[680px] rounded-3xl bg-[#fff8e1] p-6 sm:p-10"
        >
          <KudoDetail
            kudo={kudo}
            titleId="kudo-title"
            close={{ href: "/kudos" }}
          />
        </article>
      </BoardProvider>
    </main>
  );
}
