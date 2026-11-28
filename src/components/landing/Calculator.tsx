"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { format, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatKzt, formatWeight } from "@/lib/format";
import { ITEM_KINDS, type ItemKind } from "@/lib/parcel";
import type { Tariffs } from "@/lib/pricing";
import { quoteItem } from "@/lib/quote";

interface CalculatorProps {
  locale: Locale;
  tariffs: Tariffs;
  dict: Dictionary["calculator"];
  kindNames: Dictionary["itemKinds"];
}

/** Accepts "12 500", "12,500" etc. */
function parsePrice(value: string): number {
  return Number(value.replace(/[\s,]/g, ""));
}

interface StepProps {
  label: string;
  hint: string;
  value: string;
  index: number;
}

function PaymentStep({ label, hint, value, index }: StepProps) {
  return (
    <li className="relative flex gap-3 pb-4 last:pb-0">
      <span className="z-10 grid size-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">{index}</span>
      <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
        <div>
          <p className="font-semibold">{label}</p>
          <p className="hint">{hint}</p>
        </div>
        <p className="shrink-0 text-lg font-bold tabular-nums">{value}</p>
      </div>
    </li>
  );
}

export function Calculator({ locale, tariffs, dict, kindNames }: CalculatorProps) {
  const [price, setPrice] = useState("");
  const [kind, setKind] = useState<ItemKind>("cosmetics");
  const quote = useMemo(() => quoteItem(parsePrice(price), kind, tariffs), [price, kind, tariffs]);

  return (
    <div className="card grid gap-8 p-5 sm:p-8 md:grid-cols-2">
      <div className="space-y-6">
        <div>
          <label htmlFor="calc-price" className="field-label">{dict.priceLabel}</label>
          <div className="relative">
            <input
              id="calc-price"
              inputMode="numeric"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="35 000"
              className="field pr-12 text-lg"
            />
            <span className="absolute top-1/2 right-4 -translate-y-1/2 text-muted">₩</span>
          </div>
          <p className="mt-1.5 min-h-5 text-sm font-medium text-brand" aria-live="polite">
            {quote ? format(dict.approx, { kzt: formatKzt(quote.goodsKzt) }) : ""}
          </p>
        </div>

        <fieldset>
          <legend className="field-label">{dict.kindLabel}</legend>
          <div className="flex flex-wrap gap-2">
            {ITEM_KINDS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setKind(value)}
                aria-pressed={kind === value}
                className={`min-h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
                  kind === value ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink"
                }`}
              >
                {kindNames[value]}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-col justify-between gap-6 rounded-2xl bg-paper p-5" aria-live="polite">
        {quote ? (
          <div>
            <ol className="relative before:absolute before:top-3 before:bottom-3 before:left-[13px] before:w-0.5 before:bg-line">
              <PaymentStep
                index={1}
                label={dict.now}
                hint={format(dict.nowHint, { goods: formatKzt(quote.goodsKzt), fee: formatKzt(quote.serviceFeeKzt) })}
                value={formatKzt(quote.payNowKzt)}
              />
              <PaymentStep
                index={2}
                label={dict.later}
                hint={format(dict.laterHint, { kg: formatWeight(quote.weightKg) })}
                value={`≈ ${formatKzt(quote.shippingKzt)}`}
              />
            </ol>
            <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-line pt-4">
              <span className="font-semibold">{dict.total}</span>
              <span className="text-2xl font-bold tabular-nums">≈ {formatKzt(quote.totalKzt)}</span>
            </div>
          </div>
        ) : (
          <p className="text-muted">{dict.empty}</p>
        )}
        <div className="space-y-3">
          <p className="hint">{dict.note}</p>
          <Link href={`/${locale}/order`} className="btn-primary w-full">{dict.cta}</Link>
        </div>
      </div>
    </div>
  );
}
