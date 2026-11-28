import { describe, expect, test } from "vitest";
import { normalizePhone, orderInputSchema, requestCodeSchema, verifyCodeSchema } from "./validation";

describe("normalizePhone", () => {
  test.each([
    ["+7 701 123 45 67", "+77011234567"],
    ["87011234567", "+77011234567"],
    ["7 (701) 123-45-67", "+77011234567"],
    ["7011234567", "+77011234567"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  test.each(["", "12345", "+1 202 555 0100", "+7 701 123 45 6789"])("rejects %s", (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

describe("requestCodeSchema", () => {
  test("normalizes the phone", () => {
    expect(requestCodeSchema.parse({ phone: "8 701 123 45 67" })).toEqual({ phone: "+77011234567" });
  });

  test("rejects an invalid phone", () => {
    expect(requestCodeSchema.safeParse({ phone: "abc" }).success).toBe(false);
  });
});

describe("verifyCodeSchema", () => {
  test("accepts six digits with spaces", () => {
    expect(verifyCodeSchema.parse({ phone: "87011234567", code: "123 456" }).code).toBe("123456");
  });

  test.each(["12345", "1234567", "abcdef", ""])("rejects code %s", (code) => {
    expect(verifyCodeSchema.safeParse({ phone: "87011234567", code }).success).toBe(false);
  });
});

describe("orderInputSchema", () => {
  const validOrder = {
    contactName: "Айгерим",
    contactPhone: "+77011234567",
    city: "Алматы",
    comment: "",
    items: [
      {
        url: "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A1",
        title: "Toner",
        imageUrl: "",
        options: "200ml",
        quantity: 2,
        priceKrw: 18_000,
      },
    ],
  };

  test("accepts a valid order and turns empty strings into null", () => {
    const result = orderInputSchema.parse(validOrder);

    expect(result.comment).toBeNull();
    expect(result.items[0].imageUrl).toBeNull();
    expect(result.items[0].quantity).toBe(2);
  });

  test("rejects an order without items", () => {
    expect(orderInputSchema.safeParse({ ...validOrder, items: [] }).success).toBe(false);
  });

  test("rejects non-http links", () => {
    const items = [{ ...validOrder.items[0], url: "javascript:alert(1)" }];

    expect(orderInputSchema.safeParse({ ...validOrder, items }).success).toBe(false);
  });

  test("rejects zero or fractional prices and quantities", () => {
    const zeroPrice = [{ ...validOrder.items[0], priceKrw: 0 }];
    const fractionalQty = [{ ...validOrder.items[0], quantity: 1.5 }];

    expect(orderInputSchema.safeParse({ ...validOrder, items: zeroPrice }).success).toBe(false);
    expect(orderInputSchema.safeParse({ ...validOrder, items: fractionalQty }).success).toBe(false);
  });

  test("caps the number of items per order", () => {
    const items = Array.from({ length: 31 }, () => validOrder.items[0]);

    expect(orderInputSchema.safeParse({ ...validOrder, items }).success).toBe(false);
  });
});
