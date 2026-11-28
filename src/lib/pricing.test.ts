import { describe, expect, test } from "vitest";
import { calculateOrderPrice, estimateShippingKzt, type Tariffs } from "./pricing";

const tariffs: Tariffs = {
  krwToKzt: 0.37,
  usdToKzt: 520,
  serviceFeePercent: 10,
  minServiceFeeKzt: 5000,
  koreaShippingKrw: 3000,
  shippingUsdPerKg: 10,
};

describe("calculateOrderPrice", () => {
  test("converts items plus Korea shipping to tenge and applies the percentage fee", () => {
    // Arrange: 200 000 + 3 000 ₩ = 203 000 ₩ → 75 110 ₸; 10 % = 7 511 ₸
    const items = [{ priceKrw: 100_000, quantity: 2 }];

    // Act
    const price = calculateOrderPrice(items, tariffs);

    // Assert
    expect(price.itemsTotalKrw).toBe(200_000);
    expect(price.goodsKzt).toBe(75_110);
    expect(price.serviceFeeKzt).toBe(7_511);
    expect(price.payNowKzt).toBe(82_621);
  });

  test("uses the minimum fee when the percentage is below it", () => {
    const price = calculateOrderPrice([{ priceKrw: 20_000, quantity: 1 }], tariffs);

    // 23 000 ₩ → 8 510 ₸; 10 % = 851 ₸ < 5 000 ₸
    expect(price.goodsKzt).toBe(8_510);
    expect(price.serviceFeeKzt).toBe(5_000);
    expect(price.payNowKzt).toBe(13_510);
  });

  test("rounds tenge amounts up so the shop never undercharges", () => {
    const price = calculateOrderPrice([{ priceKrw: 1, quantity: 1 }], {
      ...tariffs,
      koreaShippingKrw: 0,
    });

    expect(price.goodsKzt).toBe(1);
  });

  test("sums several items with quantities", () => {
    const price = calculateOrderPrice(
      [
        { priceKrw: 10_000, quantity: 3 },
        { priceKrw: 5_500, quantity: 2 },
      ],
      tariffs,
    );

    expect(price.itemsTotalKrw).toBe(41_000);
  });

  test("returns zeros for an empty cart", () => {
    const price = calculateOrderPrice([], tariffs);

    expect(price).toEqual({ itemsTotalKrw: 0, goodsKzt: 0, serviceFeeKzt: 0, payNowKzt: 0 });
  });

  test("does not mutate the items it receives", () => {
    const items = Object.freeze([Object.freeze({ priceKrw: 1_000, quantity: 1 })]);

    expect(() => calculateOrderPrice(items, tariffs)).not.toThrow();
  });
});

describe("estimateShippingKzt", () => {
  test("multiplies weight by the per-kg tariff and USD rate", () => {
    expect(estimateShippingKzt(1.5, tariffs)).toBe(7_800);
  });

  test("returns null for missing or non-positive weight", () => {
    expect(estimateShippingKzt(null, tariffs)).toBeNull();
    expect(estimateShippingKzt(0, tariffs)).toBeNull();
    expect(estimateShippingKzt(-2, tariffs)).toBeNull();
  });
});
