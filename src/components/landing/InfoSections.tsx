import Link from "next/link";
import { format, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { whatsappLink } from "@/lib/format";
import { STORES } from "@/lib/stores";
import { StoresGrid } from "../StoresGrid";
import {
  ArrowIcon,
  CardIcon,
  DropletIcon,
  LinkIcon,
  PillIcon,
  PinIcon,
  PlugIcon,
  ShirtIcon,
  ShoeIcon,
  WhatsAppIcon,
} from "../icons";
import { SectionHeading } from "./SectionHeading";

interface SectionProps {
  dict: Dictionary;
  locale: Locale;
}

const STEP_ICONS = [LinkIcon, CardIcon, PinIcon];
const CATEGORY_ICONS = [DropletIcon, ShirtIcon, ShoeIcon, PlugIcon, PillIcon];

export function StepsSection({ dict, locale }: SectionProps) {
  const { steps } = dict;
  return (
    <section id="how" className="container-page py-14 sm:py-20">
      <SectionHeading title={steps.title} text={steps.text} />
      <ol className="mt-10 grid gap-4 md:grid-cols-3">
        {steps.items.map((step, index) => {
          const Icon = STEP_ICONS[index % STEP_ICONS.length];
          return (
            <li key={step.title} className="card relative flex flex-col p-6">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-brand text-white">
                  <Icon />
                </span>
                <span className="text-sm font-semibold text-muted">{index + 1} / {steps.items.length}</span>
              </div>
              <p className="mt-5 text-lg font-bold">{step.title}</p>
              <p className="mt-2 flex-1 text-muted">{step.text}</p>
              <p className="mt-5 rounded-xl bg-brand-soft px-3 py-2 text-[13px] font-medium text-brand">{step.note}</p>
            </li>
          );
        })}
      </ol>
      <Link href={`/${locale}/order`} className="btn-primary mt-8">
        {steps.cta}
        <ArrowIcon width={18} height={18} />
      </Link>
    </section>
  );
}

export function CatalogSection({ dict, locale }: SectionProps) {
  const { categories, brandsSection } = dict;
  const featured = STORES.filter((store) => store.featured);

  return (
    <section className="bg-surface py-14 sm:py-20">
      <div className="container-page">
        <SectionHeading title={categories.title} text={categories.text} />
        <ul className="mt-8 grid gap-2 sm:grid-cols-2 sm:gap-3 md:grid-cols-3 lg:mt-10 lg:grid-cols-5">
          {categories.items.map((item, index) => {
            const Icon = CATEGORY_ICONS[index % CATEGORY_ICONS.length];
            return (
              <li key={item.key} className="flex gap-4 rounded-2xl border border-line bg-paper p-4 lg:flex-col lg:rounded-3xl lg:p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-brand ring-1 ring-line">
                  <Icon />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="font-bold">{item.title}</p>
                  <p className="mt-1 flex-1 text-sm text-muted">{item.text}</p>
                  <p className="mt-2 text-[13px] font-medium text-ink/70">{item.examples}</p>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-14 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h3 className="text-xl font-bold tracking-tight sm:text-2xl">{brandsSection.title}</h3>
          <Link href={`/${locale}/brands`} className="btn-secondary self-start sm:self-auto">
            {brandsSection.all}
          </Link>
        </div>
        <div className="mt-6">
          <StoresGrid locale={locale} stores={featured} dict={dict} />
        </div>

        <div className="mt-8 rounded-3xl border border-dashed border-brand/40 bg-brand-soft/40 p-5 sm:p-6">
          <p className="font-bold">{brandsSection.copyTitle}</p>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {brandsSection.copySteps.map((text, index) => (
              <li key={text} className="flex gap-3 text-sm">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">{index + 1}</span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function FaqSection({ dict, shippingUsdPerKg }: { dict: Dictionary; shippingUsdPerKg: number }) {
  const { faq } = dict;
  return (
    <section className="container-page grid gap-8 py-14 sm:py-20 lg:grid-cols-[1fr_1.6fr]">
      <SectionHeading title={faq.title} text={faq.text} />
      <div className="divide-y divide-line border-y border-line">
        {faq.items.map((item) => (
          <details key={item.q} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
              {item.q}
              <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line text-muted transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="pr-10 pb-5 text-muted">{format(item.a, { usd: shippingUsdPerKg })}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function FinalCta({ dict, locale }: SectionProps) {
  const { cta } = dict;
  return (
    <section className="container-page pt-6 pb-16">
      <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-12 text-center text-white sm:px-12">
        <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-brand/50 blur-3xl" />
        <h2 className="section-title relative">{cta.title}</h2>
        <p className="relative mt-3 text-white/75">{cta.text}</p>
        <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href={`/${locale}/order`} className="btn bg-white text-ink hover:bg-white/90">
            {cta.order}
          </Link>
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">
            <WhatsAppIcon width={18} height={18} />
            {cta.whatsapp}
          </a>
        </div>
      </div>
    </section>
  );
}
