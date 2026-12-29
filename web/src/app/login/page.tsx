import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { loginWithGoogle } from "@/app/login/actions";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getTranslations("login");
  const hasError = Boolean((await searchParams).error);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-ink">
      <Image src="/assets/login/keyvisual.jpg" alt="" fill priority sizes="100vw" className="object-cover object-right" />
      <Image src="/assets/login/cover-left.png" alt="" fill sizes="100vw" className="object-fill" />
      <Image src="/assets/login/cover-bottom.png" alt="" fill sizes="100vw" className="top-auto! h-[86%]! object-fill" />
      <SkipLink />
      <SiteHeader variant="login" />
      <main id="main" data-testid="login-page" className="page-gutter relative z-10 flex flex-1 flex-col justify-center pt-[184px] pb-24 xl:justify-start xl:pt-[288px]">
        <Image
          src="/assets/shared/root-further.png"
          alt={t("keyVisualAlt")}
          width={451}
          height={200}
          priority
          className="h-auto w-[280px] sm:w-[451px]"
        />
        <div className="mt-20 flex max-w-[496px] flex-col items-start gap-6 xl:pl-4">
          <p className="text-lg leading-8 font-bold tracking-[0.5px] sm:text-xl sm:leading-10">
            <span className="block">{t("intro1")}</span>
            <span className="block">{t("intro2")}</span>
          </p>
          <form action={loginWithGoogle}>
            <button
              type="submit"
              className="flex h-[60px] cursor-pointer items-center gap-2 rounded-lg bg-gold px-6 text-[22px] leading-7 font-bold whitespace-nowrap text-ink hover:brightness-95 focus-visible:outline-2 focus-visible:outline-white"
            >
              {t("button")}
              <Image src="/assets/login/icon-google.svg" alt="" width={24} height={24} />
            </button>
          </form>
          {hasError ? (
            <p role="alert" className="text-base leading-6 font-bold text-[#ff8a80]">
              {t("error")}
            </p>
          ) : null}
        </div>
      </main>
      <SiteFooter variant="login" />
    </div>
  );
}
