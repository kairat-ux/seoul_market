import { describe, expect, test } from "vitest";
import { composeOptions, estimateParcelKg, isItemKind, KIND_WEIGHT_KG, splitOptions } from "./parcel";

describe("estimateParcelKg", () => {
  test("sums typical weights by item kind and quantity", () => {
    const kg = estimateParcelKg([
      { kind: "shoes", quantity: 1 },
      { kind: "cosmetics", quantity: 3 },
    ]);

    expect(kg).toBe(KIND_WEIGHT_KG.shoes + 3 * KIND_WEIGHT_KG.cosmetics);
  });

  test("rounds to one decimal and ignores invalid quantities", () => {
    expect(estimateParcelKg([{ kind: "cosmetics", quantity: 1 }, { kind: "other", quantity: Number.NaN }])).toBe(0.3);
    expect(estimateParcelKg([])).toBe(0);
  });
});

describe("isItemKind", () => {
  test("accepts known kinds only", () => {
    expect(isItemKind("shoes")).toBe(true);
    expect(isItemKind("car")).toBe(false);
  });
});

describe("composeOptions / splitOptions", () => {
  test("joins size, colour and note into one readable line for the manager", () => {
    expect(composeOptions({ size: " 270 ", color: "белый", note: "" })).toBe("Размер: 270; Цвет: белый");
    expect(composeOptions({ size: "", color: "", note: "50 мл" })).toBe("50 мл");
    expect(composeOptions({ size: "", color: "", note: "" })).toBe("");
  });

  test("round-trips a composed line back into fields", () => {
    const fields = { size: "M", color: "серый", note: "без логотипа" };

    expect(splitOptions(composeOptions(fields))).toEqual(fields);
  });

  test("treats free text from older orders as a note", () => {
    expect(splitOptions("L, чёрная")).toEqual({ size: "", color: "", note: "L, чёрная" });
    expect(splitOptions(null)).toEqual({ size: "", color: "", note: "" });
  });
});
