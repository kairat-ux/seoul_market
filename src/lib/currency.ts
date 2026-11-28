import type { Tariffs } from "./pricing";

const ROUND_TO_KRW = 100;

/**
 * Approximate won price for a shop that only shows dollars (e.g. Musinsa Global), via tenge with the
 * admin's rates. Rounded to 100 ₩ because it's an estimate the customer should double-check.
 */
export function usdToKrw(usd: number, rates: Pick<Tariffs, "usdToKzt" | "krwToKzt">): number {
  const krw = (usd * rates.usdToKzt) / rates.krwToKzt;
  return Math.max(ROUND_TO_KRW, Math.round(krw / ROUND_TO_KRW) * ROUND_TO_KRW);
}
