import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoresBrowser } from "@/components/StoresBrowser";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[locale]/brands">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).brandsPage.title } : {};
}

export default async function BrandsPage({ params }: PageProps<"/[locale]/brands">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="container-page py-12">
      <h1 className="page-title">{dict.brandsPage.title}</h1>
      <p className="mt-3 mb-10 max-w-2xl text-muted">{dict.brandsPage.text}</p>
      <StoresBrowser locale={locale} dict={dict} />
    </div>
  );
}
