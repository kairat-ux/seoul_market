import { HERO_EXAMPLE } from "@/content/examples";
import { format, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatKrw, formatKzt, formatWeight, whatsappLink } from "@/lib/format";
import type { Tariffs } from "@/lib/pricing";
import { quoteItem } from "@/lib/quote";
import { CheckIcon, ShoeIcon, WhatsAppIcon } from "../icons";
import { HeroLinkForm } from "./HeroLinkForm";

interface HeroProps {
  locale: Locale;
  dict: Dictionary["hero"];
  tariffs: Tariffs;
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${strong ? "text-base font-bold" : "text-sm"}`}>
      <span className={strong ? "" : "text-muted"}>{label}</span>
      <span className="shrink-0 tabular-nums">{value}</span>
    </div>
  );
}

/** A real calculation from the live tariffs, instead of a decorative illustration. */
function ExampleCard({ locale, dict, tariffs }: HeroProps) {
  const quote = quoteItem(HERO_EXAMPLE.priceKrw, HERO_EXAMPLE.kind, tariffs);
  if (!quote) return null;
  const saving = HERO_EXAMPLE.kzRetailKzt === null ? null : HERO_EXAMPLE.kzRetailKzt - quote.totalKzt;

  return (
    <aside className="card mx-auto w-full max-w-md p-6 shadow-xl shadow-ink/5">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{dict.example.title}</p>
      <div className="mt-4 flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
          <ShoeIcon width={28} height={28} />
        </span>
        <div className="min-w-0">
          <p className="font-semibold">{HERO_EXAMPLE.title[locale]}</p>
          <p className="text-sm text-muted">
            {dict.example.inKorea}: <span className="tabular-nums">{formatKrw(HERO_EXAMPLE.priceKrw)}</span>
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-3 rounded-2xl bg-paper p-4">
        <Row label={dict.example.payNow} value={formatKzt(quote.payNowKzt)} />
        <Row
          label={format(dict.example.payLater, { kg: formatWeight(quote.weightKg) })}
          value={`≈ ${formatKzt(quote.shippingKzt)}`}
        />
        <div className="border-t border-line pt-3">
          <Row label={dict.example.total} value={`≈ ${formatKzt(quote.totalKzt)}`} strong />
        </div>
      </div>

      {saving !== null && saving > 0 && HERO_EXAMPLE.kzRetailKzt !== null && (
        <div className="mt-4 flex items-baseline justify-between gap-4 text-sm">
          <span className="text-muted">
            {dict.example.inKz}: <span className="line-through">{formatKzt(HERO_EXAMPLE.kzRetailKzt)}</span>
          </span>
          <span className="rounded-full bg-ok-soft px-2.5 py-1 font-semibold text-ok">
            {format(dict.example.saving, { sum: formatKzt(saving) })}
          </span>
        </div>
      )}
    </aside>
  );
}

export function Hero({ locale, dict, tariffs }: HeroProps) {
  return (
    <section className="container-page grid items-center gap-10 pt-8 pb-10 sm:pt-14 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pb-14">
      <div>
        <p className="hidden items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted sm:inline-flex">
          <span className="size-1.5 rounded-full bg-accent" />
          {dict.badge}
        </p>
        <h1 className="font-display text-[1.75rem] leading-[1.12] font-semibold tracking-tight sm:mt-5 sm:text-5xl lg:text-[3.2rem]">
          {dict.title} <span className="text-brand">{dict.titleAccent}</span>
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">{dict.subtitle}</p>

        <div className="mt-6 max-w-xl">
          <HeroLinkForm locale={locale} label={dict.linkLabel} placeholder={dict.linkPlaceholder} button={dict.linkButton} />
        </div>

        <ul className="mt-4 flex max-w-xl flex-wrap gap-2">
          {dict.perks.map((perk) => (
            <li key={perk} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[13px] font-medium ring-1 ring-line">
              <CheckIcon width={14} height={14} className="text-ok" />
              {perk}
            </li>
          ))}
        </ul>

        <div className="mt-6 flex max-w-xl flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold whitespace-nowrap text-[#178a45] hover:underline">
            <WhatsAppIcon width={18} height={18} />
            {dict.whatsappButton}
          </a>
          <p className="hint">{dict.whatsappHint}</p>
        </div>
        <p className="mt-3 hint">* {dict.footnote}</p>
      </div>

      <ExampleCard locale={locale} dict={dict} tariffs={tariffs} />
    </section>
  );
}
