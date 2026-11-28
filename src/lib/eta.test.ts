import { describe, expect, test } from "vitest";
import { addBusinessDays, estimateArrival } from "./eta";

const iso = (date: Date) => date.toISOString().slice(0, 10);

describe("addBusinessDays", () => {
  test("skips weekends", () => {
    // Friday 2026-12-04 + 1 business day = Monday 2026-12-07
    expect(iso(addBusinessDays(new Date("2026-12-04T10:00:00Z"), 1))).toBe("2026-12-07");
  });

  test("counts from a weekend as from the next Monday", () => {
    // Saturday 2026-12-05 + 1 business day = Monday 2026-12-07
    expect(iso(addBusinessDays(new Date("2026-12-05T10:00:00Z"), 1))).toBe("2026-12-07");
  });

  test("does not mutate the input date", () => {
    const start = new Date("2026-12-01T10:00:00Z");
    addBusinessDays(start, 5);

    expect(iso(start)).toBe("2026-12-01");
  });
});

describe("estimateArrival", () => {
  test("is 10–14 business days after purchase", () => {
    // Tuesday 2026-12-01 → +10 = Tue 2026-12-15, +14 = Mon 2026-12-21
    const { from, to } = estimateArrival(new Date("2026-12-01T10:00:00Z"));

    expect(iso(from)).toBe("2026-12-15");
    expect(iso(to)).toBe("2026-12-21");
  });
});
