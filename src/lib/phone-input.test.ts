import { describe, expect, test } from "vitest";
import { maskPhoneInput } from "./phone-input";

describe("maskPhoneInput", () => {
  test.each([
    ["", ""],
    ["7", "+7"],
    ["8", "+7"],
    ["+7701", "+7 701"],
    ["87011234567", "+7 701 123 45 67"],
    ["7011234567", "+7 701 123 45 67"],
    ["+7 (701) 123-45-67", "+7 701 123 45 67"],
    ["+770112345678999", "+7 701 123 45 67"],
    ["70112", "+7 701 12"],
    ["77011234567", "+7 701 123 45 67"],
    ["77", "+7 7"],
  ])("formats %s as %s", (input, expected) => {
    expect(maskPhoneInput(input)).toBe(expected);
  });
});
