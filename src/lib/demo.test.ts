import { describe, expect, test } from "vitest";
import { isDemoMode } from "./demo";

describe("isDemoMode", () => {
  test("is on only for an explicit 1 or true", () => {
    expect(isDemoMode("1")).toBe(true);
    expect(isDemoMode("true")).toBe(true);
    expect(isDemoMode(undefined)).toBe(false);
    expect(isDemoMode("0")).toBe(false);
    expect(isDemoMode("")).toBe(false);
  });
});
