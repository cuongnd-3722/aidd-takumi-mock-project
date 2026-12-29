import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function ProtectedLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader variant="app" />
      {children}
      <SiteFooter variant="app" />
    </>
  );
}
