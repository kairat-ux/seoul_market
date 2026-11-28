import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/LegalPage";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[locale]/offer">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).legal.offerTitle } : {};
}

export default async function OfferPage({ params }: PageProps<"/[locale]/offer">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { legal } = getDictionary(locale);
  return <LegalPage title={legal.offerTitle} draftNote={legal.draft} paragraphs={legal.offerBody} />;
}
