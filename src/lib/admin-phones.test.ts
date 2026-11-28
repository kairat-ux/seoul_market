import { describe, expect, test } from "vitest";
import { parseAdminPhones } from "./admin-phones";

describe("parseAdminPhones", () => {
  test("accepts one or several numbers in any common format", () => {
    expect(parseAdminPhones("+7 707 457 45 45")).toEqual(["+77074574545"]);
    expect(parseAdminPhones("87074574545, +77012223344")).toEqual(["+77074574545", "+77012223344"]);
  });

  test("drops duplicates and empty parts", () => {
    expect(parseAdminPhones("87074574545,,+7 707 457 45 45, ")).toEqual(["+77074574545"]);
  });

  test("rejects the whole list if any number is invalid, so a typo never locks admins out silently", () => {
    expect(() => parseAdminPhones("87074574545, 123")).toThrow(/123/);
    expect(() => parseAdminPhones(" ")).toThrow();
  });
});
