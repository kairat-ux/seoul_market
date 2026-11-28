import { describe, expect, test } from "vitest";
import { findStore, STORES } from "./stores";

describe("stores", () => {
  test("every store has a unique URL-safe slug and an https link", () => {
    const slugs = STORES.map((store) => store.slug);

    expect(new Set(slugs).size).toBe(slugs.length);
    slugs.forEach((slug) => expect(slug).toMatch(/^[a-z0-9-]+$/));
    STORES.forEach((store) => expect(store.url).toMatch(/^https:\/\//));
  });

  test("marks only the stores whose product pages were checked", () => {
    expect(findStore("kream")?.autofill).toBe("manual");
    expect(findStore("29cm")?.autofill).toBe("full");
    expect(findStore("oliveyoung")?.autofill).toBe("manual");
    expect(findStore("musinsa")?.autofill).toBe("manual");
    expect(findStore("nike")?.autofill).toBeUndefined();
  });

  test("finds a store by slug", () => {
    expect(findStore("musinsa")?.name).toBe("Musinsa");
    expect(findStore("nope")).toBeNull();
  });
});
