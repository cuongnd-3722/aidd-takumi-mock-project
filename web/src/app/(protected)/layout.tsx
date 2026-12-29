import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { requireSession } from "@/server/session";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";

export default async function ProtectedLayout({ children }: LayoutProps<"/">) {
  await requireSession();
  const { common, kudos } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ common, kudos }}>
      <SkipLink />
      <SiteHeader variant="app" />
      {children}
      <SiteFooter variant="app" />
    </NextIntlClientProvider>
  );
}
