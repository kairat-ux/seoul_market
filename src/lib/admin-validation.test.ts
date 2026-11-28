import { describe, expect, test } from "vitest";
import { adminOrderUpdateSchema, bulkStatusSchema, tariffsSchema } from "./admin-validation";

describe("adminOrderUpdateSchema", () => {
  test("parses form strings, accepting comma decimals and blanks as null", () => {
    const result = adminOrderUpdateSchema.parse({
      status: "at_warehouse",
      weightKg: "1,25",
      shippingKzt: "",
      adminNote: "  ",
      eventNote: "Взвесили на складе",
    });

    expect(result).toEqual({
      status: "at_warehouse",
      weightKg: 1.25,
      shippingKzt: null,
      adminNote: null,
      eventNote: "Взвесили на складе",
      paymentUrl: null,
    });
  });

  test("accepts an https payment link and rejects other schemes", () => {
    const base = { status: "awaiting_payment" };

    expect(adminOrderUpdateSchema.parse({ ...base, paymentUrl: " https://pay.kaspi.kz/pay/abc " }).paymentUrl).toBe(
      "https://pay.kaspi.kz/pay/abc",
    );
    expect(adminOrderUpdateSchema.safeParse({ ...base, paymentUrl: "http://pay.kaspi.kz/x" }).success).toBe(false);
    expect(adminOrderUpdateSchema.safeParse({ ...base, paymentUrl: "javascript:alert(1)" }).success).toBe(false);
  });

  test("rejects unknown statuses and negative numbers", () => {
    expect(adminOrderUpdateSchema.safeParse({ status: "lost" }).success).toBe(false);
    expect(adminOrderUpdateSchema.safeParse({ status: "new", weightKg: "-1" }).success).toBe(false);
    expect(adminOrderUpdateSchema.safeParse({ status: "new", shippingKzt: "12.5" }).success).toBe(false);
  });
});

describe("tariffsSchema", () => {
  const valid = {
    krwToKzt: "0,37",
    usdToKzt: "520",
    serviceFeePercent: "10",
    minServiceFeeKzt: "5000",
    koreaShippingKrw: "3000",
    shippingUsdPerKg: "10",
  };

  test("parses numeric strings into tariffs", () => {
    expect(tariffsSchema.parse(valid)).toEqual({
      krwToKzt: 0.37,
      usdToKzt: 520,
      serviceFeePercent: 10,
      minServiceFeeKzt: 5000,
      koreaShippingKrw: 3000,
      shippingUsdPerKg: 10,
    });
  });

  test("rejects zero exchange rates and fees above 100 %", () => {
    expect(tariffsSchema.safeParse({ ...valid, krwToKzt: "0" }).success).toBe(false);
    expect(tariffsSchema.safeParse({ ...valid, serviceFeePercent: "150" }).success).toBe(false);
    expect(tariffsSchema.safeParse({ ...valid, minServiceFeeKzt: "abc" }).success).toBe(false);
  });
});

describe("bulkStatusSchema", () => {
  test("parses form ids and removes duplicates", () => {
    expect(bulkStatusSchema.parse({ status: "shipped", orderIds: ["3", "5", "3"] })).toEqual({
      status: "shipped",
      orderIds: [3, 5],
    });
  });

  test("rejects an empty selection or junk ids", () => {
    expect(bulkStatusSchema.safeParse({ status: "shipped", orderIds: [] }).success).toBe(false);
    expect(bulkStatusSchema.safeParse({ status: "shipped", orderIds: ["abc"] }).success).toBe(false);
  });
});
