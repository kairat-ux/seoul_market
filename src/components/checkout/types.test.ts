import { describe, expect, test } from "vitest";
import { orderInputSchema } from "@/lib/validation";
import { buildOrderPayload, isInvalidWholeNumber, parseWholeNumber, type DraftItem } from "./types";

const draft: DraftItem = {
  key: "item-1",
  url: "https://www.musinsa.com/products/1",
  title: "Футболка",
  imageUrl: null,
  size: "L",
  color: "чёрный",
  note: "",
  kind: "clothes",
  quantity: "2",
  priceKrw: "29 000",
};

describe("buildOrderPayload", () => {
  test("produces a payload the server schema accepts", () => {
    // Arrange
    const contact = { name: "Тест", phone: "8 701 555 00 11", city: "Алматы", comment: "" };

    // Act
    const result = orderInputSchema.safeParse(buildOrderPayload(contact, [draft]));

    // Assert
    expect(result.success).toBe(true);
    expect(result.data?.contactPhone).toBe("+77015550011");
    expect(result.data?.items[0]).toMatchObject({
      quantity: 2,
      priceKrw: 29000,
      imageUrl: null,
      options: "Размер: L; Цвет: чёрный",
    });
  });
});

describe("parseWholeNumber", () => {
  test("accepts spaced and comma-grouped digits, rejects decimals and text", () => {
    expect(parseWholeNumber("29 000")).toBe(29000);
    expect(parseWholeNumber("29,000")).toBe(29000);
    expect(parseWholeNumber("1.5")).toBeNaN();
    expect(parseWholeNumber("abc")).toBeNaN();
  });
});

describe("isInvalidWholeNumber", () => {
  test("flags typed values that can't be a price in won, but not an empty field", () => {
    expect(isInvalidWholeNumber("623.46")).toBe(true);
    expect(isInvalidWholeNumber("$45")).toBe(true);
    expect(isInvalidWholeNumber("0")).toBe(true);
    expect(isInvalidWholeNumber("62 300")).toBe(false);
    expect(isInvalidWholeNumber("  ")).toBe(false);
  });
});
