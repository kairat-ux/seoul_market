import { describe, expect, test } from "vitest";
import { buildStatusSms } from "./notifications";

const base = { id: 42, payNowKzt: 27_570, shippingKzt: 4_160 };
const SITE = "https://seoulmarket.kz";
const normalize = (text: string | null) => text?.replace(/\s/g, " ") ?? null;

describe("buildStatusSms", () => {
  test("asks for payment with the amount and a link to the order", () => {
    expect(normalize(buildStatusSms({ ...base, status: "awaiting_payment" }, SITE))).toBe(
      "Seoul Market: заказ №42 ждёт оплаты, 27 570 ₸. Счёт в Kaspi. https://seoulmarket.kz/ru/account/orders/42",
    );
  });

  test("announces the weighed parcel with the shipping cost", () => {
    expect(normalize(buildStatusSms({ ...base, status: "at_warehouse" }, SITE))).toContain("доставка при получении 4 160 ₸");
  });

  test("leaves out the shipping cost when it is unknown", () => {
    expect(buildStatusSms({ ...base, shippingKzt: null, status: "at_warehouse" }, SITE)).not.toContain("доставка");
  });

  test("tells the customer the parcel can be picked up", () => {
    expect(buildStatusSms({ ...base, status: "arrived" }, SITE)).toContain("прибыл в Алматы");
  });

  test.each(["new", "paid", "purchased", "shipped", "delivered"] as const)("sends nothing for %s", (status) => {
    expect(buildStatusSms({ ...base, status }, SITE)).toBeNull();
  });

  test("works without a site URL", () => {
    expect(buildStatusSms({ ...base, status: "cancelled" }, "")).toBe("Seoul Market: заказ №42 отменён. Вопросы: WhatsApp.");
  });
});
