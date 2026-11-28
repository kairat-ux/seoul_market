import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MobileActionBar } from "@/components/MobileActionBar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { isDemoMode } from "@/lib/demo";
import { WhatsAppIcon } from "@/components/icons";
import { HTML_LANG, isLocale, LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { whatsappLink } from "@/lib/format";
import { onest, unbounded } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    metadataBase: new URL(siteUrl),
    title: { default: dict.meta.title, template: "%s · Seoul Market" },
    description: dict.meta.description,
    alternates: { languages: { ru: "/ru", kk: "/kz" } },
    openGraph: { title: dict.meta.title, description: dict.meta.description, siteName: "Seoul Market", type: "website" },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <html lang={HTML_LANG[locale]} className={`${onest.variable} ${unbounded.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#content" className="sr-only z-50 rounded-full bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          {dict.nav.skip}
        </a>
        {isDemoMode() && (
          <p className="bg-warn-soft px-4 py-2 text-center text-sm text-warn">{dict.nav.demoBanner}</p>
        )}
        <SiteHeader locale={locale} dict={dict.nav} />
        <main id="content" className="flex-1">{children}</main>
        <SiteFooter locale={locale} dict={dict} />
        <Suspense fallback={null}>
          <MobileActionBar locale={locale} orderLabel={dict.nav.order} whatsappHref={whatsappLink()} />
        </Suspense>
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className="fixed right-5 bottom-5 z-50 hidden size-14 sm:grid place-items-center rounded-full bg-[#1fa855] text-white shadow-lg shadow-black/20 transition-transform hover:scale-105"
        >
          <WhatsAppIcon width={28} height={28} />
        </a>
      </body>
    </html>
  );
}
