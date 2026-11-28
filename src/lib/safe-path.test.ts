import { describe, expect, test } from "vitest";
import { safeNextPath } from "./safe-path";

describe("safeNextPath", () => {
  test("keeps same-site relative paths", () => {
    expect(safeNextPath("/ru/order?url=x", "/ru")).toBe("/ru/order?url=x");
  });

  test.each([undefined, null, "", "https://evil.com", "//evil.com", "/\\evil.com", 42])(
    "falls back for %s",
    (value) => {
      expect(safeNextPath(value, "/ru")).toBe("/ru");
    },
  );
});
