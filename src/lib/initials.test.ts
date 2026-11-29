import { describe, expect, test } from "vitest";
import { initials } from "./initials";

describe("initials", () => {
  test("takes the first letters of the first two words", () => {
    expect(initials("айгерим нурланова", "+77011234567")).toBe("АН");
    expect(initials("  Дана  ", "+77011234567")).toBe("Д");
    expect(initials("Kim Min Jun", "+77011234567")).toBe("KM");
  });

  test("falls back to the last two phone digits when there is no name", () => {
    expect(initials("", "+77011234567")).toBe("67");
  });
});
