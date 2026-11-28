import { describe, expect, test } from "vitest";
import { formatKrw, formatKzt, formatPhone, formatUsd, formatWeight, whatsappLinkTo } from "./format";
import { isOrderStatus, statusStep } from "./order-status";
import { decodeSession, encodeSession } from "./session";

describe("session tokens", () => {
  test("round-trips user id and role", async () => {
    const token = await encodeSession({ userId: "u-1", role: "admin" });

    expect(await decodeSession(token)).toEqual({ userId: "u-1", role: "admin" });
  });

  test("rejects missing and tampered tokens", async () => {
    const token = await encodeSession({ userId: "u-1", role: "customer" });
    const tampered = `${token.slice(0, -2)}xx`;

    expect(await decodeSession(undefined)).toBeNull();
    expect(await decodeSession(tampered)).toBeNull();
    expect(await decodeSession("not-a-jwt")).toBeNull();
  });
});

describe("format", () => {
  test("formats money and weight with Russian grouping", () => {
    expect(formatKzt(1234567).replace(/\s/g, " ")).toBe("1 234 567 ₸");
    expect(formatKrw(29000).replace(/\s/g, " ")).toBe("29 000 ₩");
    expect(formatUsd(27.29)).toBe("$27.29");
    expect(formatUsd(1250)).toBe("$1,250.00");
    expect(formatWeight(0.8)).toBe("0,8");
  });

  test("groups Kazakhstan phone digits and leaves other strings alone", () => {
    expect(formatPhone("+77011234567")).toBe("+7 701 123 45 67");
    expect(formatPhone("12345")).toBe("12345");
  });

  test("builds a WhatsApp link from any phone format", () => {
    expect(whatsappLinkTo("+7 (701) 555-00-11", "Привет")).toBe(
      "https://wa.me/77015550011?text=%D0%9F%D1%80%D0%B8%D0%B2%D0%B5%D1%82",
    );
  });
});

describe("order status", () => {
  test("knows the flow order and rejects unknown values", () => {
    expect(statusStep("new")).toBe(0);
    expect(statusStep("delivered")).toBe(7);
    expect(statusStep("cancelled")).toBe(-1);
    expect(isOrderStatus("shipped")).toBe(true);
    expect(isOrderStatus("lost")).toBe(false);
  });
});
