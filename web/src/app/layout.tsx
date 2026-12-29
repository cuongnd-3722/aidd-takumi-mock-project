import type { Metadata } from "next";
import { Montserrat, Montserrat_Alternates } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { ToastRegion } from "@/components/ui/toast";
import { ToastProvider } from "@/hooks/use-toast";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "700"],
  variable: "--font-montserrat",
});

const montserratAlternates = Montserrat_Alternates({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--font-montserrat-alternates",
});

export const metadata: Metadata = {
  title: "Sun* Annual Awards 2025",
  description: "Sun* Annual Awards 2025",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const { common } = await getMessages();
  return (
    <html lang={locale} data-scroll-behavior="smooth" className={`${montserrat.variable} ${montserratAlternates.variable} antialiased`}>
      <body className="flex min-h-screen flex-col font-sans">
        <NextIntlClientProvider messages={{ common }}>
          <ToastProvider>
            {children}
            <ToastRegion />
          </ToastProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
