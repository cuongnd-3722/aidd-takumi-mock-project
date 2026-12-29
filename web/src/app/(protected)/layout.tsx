import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { getCurrentProfile } from "@/server/session";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";

export default async function ProtectedLayout({ children }: LayoutProps<"/">) {
  const profile = await getCurrentProfile();
  const { common, kudos } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ common, kudos }}>
      <SkipLink />
      <SiteHeader variant="app" account={{ name: profile.full_name, avatarUrl: profile.avatar_url }} />
      {children}
      <SiteFooter variant="app" />
    </NextIntlClientProvider>
  );
}
