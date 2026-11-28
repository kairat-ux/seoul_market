import { estimateParcelKg, type ItemKind } from "./parcel";
import { calculateOrderPrice, estimateShippingKzt, type Tariffs } from "./pricing";

export interface ItemQuote {
  goodsKzt: number;
  serviceFeeKzt: number;
  payNowKzt: number;
  weightKg: number;
  shippingKzt: number;
  totalKzt: number;
}

/** Full estimate for one item: paid now (goods + fee) and on pickup (shipping by typical weight). */
export function quoteItem(priceKrw: number, kind: ItemKind, tariffs: Tariffs): ItemQuote | null {
  if (!Number.isFinite(priceKrw) || priceKrw <= 0) return null;
  const order = calculateOrderPrice([{ priceKrw: Math.round(priceKrw), quantity: 1 }], tariffs);
  const weightKg = estimateParcelKg([{ kind, quantity: 1 }]);
  const shippingKzt = estimateShippingKzt(weightKg, tariffs) ?? 0;
  return {
    goodsKzt: order.goodsKzt,
    serviceFeeKzt: order.serviceFeeKzt,
    payNowKzt: order.payNowKzt,
    weightKg,
    shippingKzt,
    totalKzt: order.payNowKzt + shippingKzt,
  };
}
