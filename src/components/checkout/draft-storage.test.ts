import { describe, expect, test } from "vitest";
import { parseDraft, serializeDraft, type CheckoutDraft } from "./draft-storage";

const draft: CheckoutDraft = {
  items: [
    {
      key: "item-1",
      url: "https://shop.kr/a",
      title: "Toner",
      imageUrl: null,
      size: "",
      color: "",
      note: "200 мл",
      kind: "cosmetics",
      quantity: "2",
      priceKrw: "18000",
    },
  ],
  contact: { name: "Айгерим", phone: "+77011234567", city: "Алматы", address: "", comment: "" },
};

describe("checkout draft storage", () => {
  test("round-trips a draft", () => {
    expect(parseDraft(serializeDraft(draft))).toEqual(draft);
  });

  test("restores a draft saved before the address field existed", () => {
    const { name, phone, city, comment } = draft.contact;
    const oldContact = { name, phone, city, comment };
    const restored = parseDraft(JSON.stringify({ version: 1, items: draft.items, contact: oldContact }));

    expect(restored?.contact.address).toBe("");
  });

  test("returns null for missing, corrupted or foreign data", () => {
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft("{not json")).toBeNull();
    expect(parseDraft(JSON.stringify({ version: 999, items: [] }))).toBeNull();
    expect(parseDraft(JSON.stringify({ version: 1, items: [{ url: 5 }], contact: {} }))).toBeNull();
  });

  test("drops items with non-http links instead of restoring them", () => {
    const bad = { ...draft, items: [{ ...draft.items[0], url: "javascript:alert(1)" }] };

    expect(parseDraft(serializeDraft(bad))).toBeNull();
  });
});
