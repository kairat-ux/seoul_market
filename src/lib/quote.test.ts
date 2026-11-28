import { describe, expect, test } from "vitest";
import { quoteItem } from "./quote";
import type { Tariffs } from "./pricing";

const tariffs: Tariffs = {
  krwToKzt: 0.37,
  usdToKzt: 520,
  serviceFeePercent: 10,
  minServiceFeeKzt: 5000,
  koreaShippingKrw: 3000,
  shippingUsdPerKg: 10,
};

describe("quoteItem", () => {
  test("splits a single item into what is paid now and on pickup", () => {
    // 139 000 + 3 000 = 142 000 ₩ × 0.37 = 52 540 ₸; fee 5 254 ₸; shoes 1.5 kg × 10 $ × 520 = 7 800 ₸
    const quote = quoteItem(139_000, "shoes", tariffs);

    expect(quote).toEqual({
      goodsKzt: 52_540,
      serviceFeeKzt: 5_254,
      payNowKzt: 57_794,
      weightKg: 1.5,
      shippingKzt: 7_800,
      totalKzt: 65_594,
    });
  });

  test("returns null for a missing or invalid price", () => {
    expect(quoteItem(0, "shoes", tariffs)).toBeNull();
    expect(quoteItem(Number.NaN, "shoes", tariffs)).toBeNull();
  });
});
