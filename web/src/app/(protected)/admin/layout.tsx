import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  const { common, kudos, admin } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ common, kudos, admin }}>
      <main
        id="main"
        className="min-h-[calc(100dvh-91px)] bg-[#999] pt-32 pb-16 text-ink lg:pt-[112px]"
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8 xl:px-20">
          {children}
        </div>
      </main>
    </NextIntlClientProvider>
  );
}
