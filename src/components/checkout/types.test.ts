import { describe, expect, test } from "vitest";
import { orderInputSchema } from "@/lib/validation";
import { buildOrderPayload, isInvalidWholeNumber, mergeRestoredContact, parseWholeNumber, type DraftItem } from "./types";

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
    const contact = { name: "Тест", phone: "8 701 555 00 11", city: "Алматы", address: "", comment: "" };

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

describe("delivery address", () => {
  const base = { name: "Тест", phone: "87015550011", comment: "" };

  test("is sent for courier cities and dropped for pickup in Almaty", () => {
    const courier = buildOrderPayload({ ...base, city: "Астана", address: "ул. Абая 1" }, [draft]);
    const pickup = buildOrderPayload({ ...base, city: "Алматы", address: "ул. Абая 1" }, [draft]);

    expect(courier.address).toBe("ул. Абая 1");
    expect(pickup.address).toBe("");
  });
});

describe("mergeRestoredContact", () => {
  const defaults = { name: "Аккаунт", phone: "+77010000001", city: "Астана", address: "ул. Абая 1" };
  const draftContact = { name: "Черновик", phone: "+77019999999", city: "Шымкент", address: "", comment: "позвонить" };

  test("account name and phone win over the draft, the draft comment is kept", () => {
    const merged = mergeRestoredContact(defaults, draftContact);

    expect(merged).toMatchObject({ name: "Аккаунт", phone: "+77010000001", comment: "позвонить" });
  });

  test("a draft without an address takes the saved default city and address together", () => {
    expect(mergeRestoredContact(defaults, draftContact)).toMatchObject({ city: "Астана", address: "ул. Абая 1" });
  });

  test("an address typed in the draft wins, with its own city", () => {
    const merged = mergeRestoredContact(defaults, { ...draftContact, address: "пр. Республики 5" });

    expect(merged).toMatchObject({ city: "Шымкент", address: "пр. Республики 5" });
  });

  test("without a saved address the draft city is kept", () => {
    const merged = mergeRestoredContact({ name: "", phone: "", city: "Алматы", address: "" }, draftContact);

    expect(merged).toMatchObject({ name: "Черновик", phone: "+77019999999", city: "Шымкент", address: "" });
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
