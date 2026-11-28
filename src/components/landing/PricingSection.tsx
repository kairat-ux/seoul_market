import { format, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatNumber } from "@/lib/format";
import type { Tariffs } from "@/lib/pricing";
import { Calculator } from "./Calculator";
import { SectionHeading } from "./SectionHeading";

interface PricingSectionProps {
  locale: Locale;
  dict: Dictionary;
  tariffs: Tariffs;
}

const KRW_PER_RATE_DISPLAY = 1000;

interface PriceCardProps {
  title: string;
  value: string;
  hint: string;
}

function PriceCard({ title, value, hint }: PriceCardProps) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <p className="text-sm text-muted">{title}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
      <p className="mt-2 text-sm text-muted">{hint}</p>
    </div>
  );
}

export function PricingSection({ locale, dict, tariffs }: PricingSectionProps) {
  const { pricing } = dict;
  const kztPerThousand = formatNumber(Math.round(tariffs.krwToKzt * KRW_PER_RATE_DISPLAY));

  return (
    <section id="calculator" className="container-page py-14 sm:py-20">
      <SectionHeading title={pricing.title} text={pricing.text} />

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <PriceCard title={pricing.rate} value={format(pricing.rateValue, { kzt: kztPerThousand })} hint={pricing.rateHint} />
        <PriceCard
          title={pricing.fee}
          value={format(pricing.feeValue, { percent: tariffs.serviceFeePercent })}
          hint={format(pricing.feeHint, {
            min: formatNumber(tariffs.minServiceFeeKzt),
            korea: formatNumber(tariffs.koreaShippingKrw),
          })}
        />
        <PriceCard
          title={pricing.shipping}
          value={format(pricing.shippingValue, { usd: tariffs.shippingUsdPerKg })}
          hint={pricing.shippingHint}
        />
      </div>

      <h3 className="mt-12 mb-5 text-xl font-bold tracking-tight sm:text-2xl">{dict.calculator.title}</h3>
      <Calculator locale={locale} tariffs={tariffs} dict={dict.calculator} kindNames={dict.itemKinds} />
    </section>
  );
}
