/** Exchange rates and tariffs used to price an order. Kept in the settings table, edited by admins. */
export interface Tariffs {
  krwToKzt: number;
  usdToKzt: number;
  serviceFeePercent: number;
  minServiceFeeKzt: number;
  koreaShippingKrw: number;
  shippingUsdPerKg: number;
}

export interface PricedItem {
  priceKrw: number;
  quantity: number;
}

export interface OrderPrice {
  itemsTotalKrw: number;
  /** Items + shipping inside Korea, converted to tenge. */
  goodsKzt: number;
  serviceFeeKzt: number;
  /** What the customer pays up front; international shipping is paid on pickup. */
  payNowKzt: number;
}

const CENTS = 100;
const PERCENT = 100;

/** Rounds up to whole tenge, ignoring float noise below a hundredth (75110.000000001 → 75110). */
function ceilTenge(amount: number): number {
  return Math.ceil(Math.round(amount * CENTS) / CENTS);
}

export function calculateOrderPrice(
  items: readonly Readonly<PricedItem>[],
  tariffs: Tariffs,
): OrderPrice {
  const itemsTotalKrw = items.reduce((sum, item) => sum + item.priceKrw * item.quantity, 0);
  if (itemsTotalKrw === 0) {
    return { itemsTotalKrw: 0, goodsKzt: 0, serviceFeeKzt: 0, payNowKzt: 0 };
  }

  const goodsKzt = ceilTenge((itemsTotalKrw + tariffs.koreaShippingKrw) * tariffs.krwToKzt);
  const percentFee = ceilTenge((goodsKzt * tariffs.serviceFeePercent) / PERCENT);
  const serviceFeeKzt = Math.max(percentFee, tariffs.minServiceFeeKzt);

  return { itemsTotalKrw, goodsKzt, serviceFeeKzt, payNowKzt: goodsKzt + serviceFeeKzt };
}

/** International air shipping estimate in tenge; null when the weight is unknown. */
export function estimateShippingKzt(weightKg: number | null, tariffs: Tariffs): number | null {
  if (weightKg === null || !(weightKg > 0)) return null;
  return ceilTenge(weightKg * tariffs.shippingUsdPerKg * tariffs.usdToKzt);
}
