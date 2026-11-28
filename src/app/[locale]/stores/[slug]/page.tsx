import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalIcon } from "@/components/icons";
import { HeroLinkForm } from "@/components/landing/HeroLinkForm";
import { StoresGrid } from "@/components/StoresGrid";
import { format, isLocale, LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { findStore, STORES } from "@/lib/stores";

type StorePageProps = PageProps<"/[locale]/stores/[slug]">;

const RELATED_COUNT = 4;

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => STORES.map((store) => ({ locale, slug: store.slug })));
}

export async function generateMetadata({ params }: StorePageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const store = findStore(slug);
  if (!isLocale(locale) || !store) return {};
  const { storePage } = getDictionary(locale);
  return {
    title: format(storePage.metaTitle, { store: store.name }),
    description: format(storePage.metaDescription, { store: store.name }),
    alternates: {
      canonical: `/${locale}/stores/${slug}`,
      languages: { ru: `/ru/stores/${slug}`, kk: `/kz/stores/${slug}` },
    },
  };
}

/** SEO landing for one store: how to order from it, what to watch for, and the link form. */
export default async function StorePage({ params }: StorePageProps) {
  const { locale, slug } = await params;
  const store = findStore(slug);
  if (!isLocale(locale) || !store) notFound();
  const dict = getDictionary(locale);
  const { storePage, brandsSection, hero } = dict;
  const related = STORES.filter((other) => other.category === store.category && other.slug !== store.slug)
    .concat(STORES.filter((other) => other.category !== store.category && other.featured))
    .slice(0, RELATED_COUNT);

  return (
    <div className="container-page max-w-4xl py-10 sm:py-14">
      <Link href={`/${locale}/brands`} className="text-sm text-muted hover:text-ink">← {storePage.back}</Link>
      <p className="mt-6 text-sm font-medium text-brand">{dict.categoryNames[store.category]}</p>
      <h1 className="page-title mt-2">{format(storePage.title, { store: store.name })}</h1>
      <p className="mt-4 text-lg text-muted">{format(storePage.intro, { store: store.name })}</p>

      <section className="card mt-8 p-5 sm:p-6">
        <h2 className="mb-4 font-bold">{format(storePage.formTitle, { store: store.name })}</h2>
        <HeroLinkForm locale={locale} label={hero.linkLabel} placeholder={hero.linkPlaceholder} button={hero.linkButton} />
        {store.autofill && (
          <p className={`mt-3 rounded-xl px-4 py-2.5 text-sm ${store.autofill === "full" ? "bg-ok-soft text-ok" : "bg-paper text-muted"}`}>
            {format(storePage.autofill[store.autofill], { store: store.name })}
          </p>
        )}
        <a href={store.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
          {format(storePage.open, { store: store.name })}
          <ExternalIcon width={14} height={14} />
        </a>
      </section>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="text-xl font-bold tracking-tight">{storePage.howTitle}</h2>
          <ol className="mt-4 space-y-3">
            {brandsSection.copySteps.map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="text-xl font-bold tracking-tight">{storePage.tipsTitle}</h2>
          <ul className="mt-4 space-y-3">
            {storePage.tips[store.category].map((tip) => (
              <li key={tip} className="rounded-2xl bg-surface p-4 ring-1 ring-line">{tip}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-12">
        <h2 className="mb-4 text-xl font-bold tracking-tight">{storePage.otherStores}</h2>
        <StoresGrid locale={locale} stores={related} dict={dict} />
      </section>
    </div>
  );
}
