import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { KudosUiProvider } from "@/components/kudos/kudos-ui-provider";
import { NoticesProvider } from "@/components/notifications/notices-provider";
import { getHashtags } from "@/server/content";
import { countUnreadOrZero } from "@/server/notifications";
import { getCurrentProfile } from "@/server/session";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";

export default async function ProtectedLayout({ children }: LayoutProps<"/">) {
  const [profile, hashtags, unread] = await Promise.all([getCurrentProfile(), getHashtags(), countUnreadOrZero()]);
  const { common, kudos } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ common, kudos }}>
      <KudosUiProvider hashtags={hashtags}>
        <NoticesProvider initialUnread={unread}>
          <SkipLink />
          <SiteHeader variant="app" account={{ name: profile.full_name, avatarUrl: profile.avatar_url, isAdmin: profile.role === "admin" }} />
          {children}
          <SiteFooter variant="app" />
        </NoticesProvider>
      </KudosUiProvider>
    </NextIntlClientProvider>
  );
}
