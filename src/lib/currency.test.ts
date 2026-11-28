import { describe, expect, test } from "vitest";
import { usdToKrw } from "./currency";

const rates = { krwToKzt: 0.37, usdToKzt: 520 };

describe("usdToKrw", () => {
  test("converts through tenge with the admin's rates and rounds to 100 won", () => {
    // 27.29 × 520 = 14 190.8 ₸ → / 0.37 = 38 353 ₩ → 38 400 ₩
    expect(usdToKrw(27.29, rates)).toBe(38_400);
  });

  test("never returns zero or less for a positive price", () => {
    expect(usdToKrw(0.01, rates)).toBe(100);
  });
});
