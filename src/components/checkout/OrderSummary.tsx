"use client";

import { useMemo } from "react";
import { format } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatKzt, formatWeight } from "@/lib/format";
import { estimateParcelKg } from "@/lib/parcel";
import { calculateOrderPrice, estimateShippingKzt, type Tariffs } from "@/lib/pricing";
import { parseWholeNumber, toOrderItems, type DraftItem } from "./types";

interface OrderSummaryProps {
  items: readonly DraftItem[];
  tariffs: Tariffs;
  dict: Dictionary["checkout"];
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? "text-base font-bold" : ""}`}>
      <span className={strong ? "" : "text-muted"}>{label}</span>
      <span className="shrink-0 tabular-nums">{value}</span>
    </div>
  );
}

/** What is paid now (exact) and on pickup (estimated from item kinds), plus the rough total. */
export function OrderSummary({ items, tariffs, dict }: OrderSummaryProps) {
  const summary = useMemo(() => {
    const priced = toOrderItems(items).filter((item) => item.priceKrw > 0 && item.quantity > 0);
    const price = calculateOrderPrice(priced, tariffs);
    const weightKg = estimateParcelKg(items.map((item) => ({ kind: item.kind, quantity: parseWholeNumber(item.quantity) })));
    const shippingKzt = price.payNowKzt > 0 ? estimateShippingKzt(weightKg, tariffs) : null;
    return { price, weightKg, shippingKzt };
  }, [items, tariffs]);

  const { price, weightKg, shippingKzt } = summary;
  return (
    <div className="space-y-2 rounded-2xl bg-paper p-4 text-sm">
      <Row label={dict.goods} value={formatKzt(price.goodsKzt)} />
      <Row label={dict.fee} value={formatKzt(price.serviceFeeKzt)} />
      <div className="border-t border-line pt-2">
        <Row label={dict.payNow} value={formatKzt(price.payNowKzt)} strong />
      </div>
      {shippingKzt !== null && (
        <>
          <Row label={format(dict.shippingEstimate, { kg: formatWeight(weightKg) })} value={`≈ ${formatKzt(shippingKzt)}`} />
          <Row label={dict.totalEstimate} value={`≈ ${formatKzt(price.payNowKzt + shippingKzt)}`} />
        </>
      )}
      <p className="pt-1 hint">{format(dict.shippingLater, { usd: tariffs.shippingUsdPerKg })}</p>
    </div>
  );
}
