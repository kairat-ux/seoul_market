import { describe, expect, test } from "vitest";
import { buildNoteTemplates, needsAttention } from "./admin-attention";

const HOUR = 60 * 60 * 1000;
const NOW = new Date("2026-12-01T12:00:00Z").getTime();

describe("needsAttention", () => {
  test("flags new orders nobody has looked at for over 2 hours", () => {
    expect(needsAttention({ status: "new", updatedAt: new Date(NOW - 3 * HOUR) }, NOW)).toBe(true);
    expect(needsAttention({ status: "new", updatedAt: new Date(NOW - 1 * HOUR) }, NOW)).toBe(false);
  });

  test("flags paid orders not bought within 2 days", () => {
    expect(needsAttention({ status: "paid", updatedAt: new Date(NOW - 49 * HOUR) }, NOW)).toBe(true);
    expect(needsAttention({ status: "paid", updatedAt: new Date(NOW - 47 * HOUR) }, NOW)).toBe(false);
  });

  test("ignores statuses waiting on the customer or the carrier", () => {
    expect(needsAttention({ status: "awaiting_payment", updatedAt: new Date(NOW - 100 * HOUR) }, NOW)).toBe(false);
    expect(needsAttention({ status: "shipped", updatedAt: new Date(NOW - 100 * HOUR) }, NOW)).toBe(false);
  });
});

describe("buildNoteTemplates", () => {
  test("fills amounts and phone into ready-made customer messages", () => {
    const templates = buildNoteTemplates({ payNowKzt: 22_760, shippingKzt: 4_160, weightKg: "0.80", contactPhone: "+77023334455" });
    const text = templates.map((template) => template.text.replace(/\s/g, " ")).join("\n");

    expect(templates.map((template) => template.status)).toEqual(["awaiting_payment", "at_warehouse", "arrived", "cancelled"]);
    expect(text).toContain("22 760 ₸");
    expect(text).toContain("+7 702 333 44 55");
    expect(text).toContain("0,8 кг");
    expect(text).toContain("4 160 ₸");
  });

  test("leaves out weight and shipping until they are known", () => {
    const [, warehouse] = buildNoteTemplates({ payNowKzt: 1000, shippingKzt: null, weightKg: null, contactPhone: "+77000000000" });

    expect(warehouse.text).not.toMatch(/кг|₸/);
  });
});
