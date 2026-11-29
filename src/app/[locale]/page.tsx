import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Hero } from "@/components/landing/Hero";
import { CatalogSection, FaqSection, FinalCta, StepsSection } from "@/components/landing/InfoSections";
import { PricingSection } from "@/components/landing/PricingSection";
import { AccountDeletedNotice } from "@/components/profile/AccountDeletedNotice";
import { GuaranteesStrip, TrustSection } from "@/components/landing/TrustSections";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCachedTariffs } from "@/lib/tariffs-cache";

/** Order: promise → reassurance → how → what → proof → price → objections → action. */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const tariffs = await getCachedTariffs();

  return (
    <>
      <Suspense fallback={null}>
        <AccountDeletedNotice message={dict.profile.deleted} />
      </Suspense>
      <Hero locale={locale} dict={dict.hero} tariffs={tariffs} />
      <GuaranteesStrip dict={dict.trust} />
      <StepsSection dict={dict} locale={locale} />
      <CatalogSection dict={dict} locale={locale} />
      <TrustSection dict={dict.trust} />
      <PricingSection locale={locale} dict={dict} tariffs={tariffs} />
      <FaqSection dict={dict} shippingUsdPerKg={tariffs.shippingUsdPerKg} />
      <FinalCta dict={dict} locale={locale} />
    </>
  );
}
