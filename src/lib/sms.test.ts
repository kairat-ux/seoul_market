import { describe, expect, test, vi } from "vitest";
import { createMobizonSender, resolveSmsSender } from "./sms";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("createMobizonSender", () => {
  test("posts a form-encoded message with the digits-only recipient", async () => {
    // Arrange
    const fetchMock = vi.fn(async () => jsonResponse({ code: 0, data: { messageId: 7 }, message: "" }));
    const sender = createMobizonSender({ apiKey: "KEY", from: "SeoulMkt", fetchImpl: fetchMock });

    // Act
    const result = await sender.send("+77011234567", "Код 123456");

    // Assert
    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.mobizon.kz/service/message/sendSmsMessage?output=json&api=v1&apiKey=KEY");
    expect(init.method).toBe("POST");
    const body = new URLSearchParams(String(init.body));
    expect(body.get("recipient")).toBe("77011234567");
    expect(body.get("text")).toBe("Код 123456");
    expect(body.get("from")).toBe("SeoulMkt");
  });

  test("reports provider errors and network failures without throwing", async () => {
    const rejected = createMobizonSender({
      apiKey: "KEY",
      fetchImpl: async () => jsonResponse({ code: 1, data: {}, message: "bad recipient" }),
    });
    const offline = createMobizonSender({
      apiKey: "KEY",
      fetchImpl: async () => {
        throw new Error("ECONNRESET");
      },
    });

    expect(await rejected.send("+77011234567", "x")).toEqual({ ok: false, error: "mobizon code 1: bad recipient" });
    expect(await offline.send("+77011234567", "x")).toEqual({ ok: false, error: "ECONNRESET" });
  });

  test("omits the sender name when none is configured", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ code: 0, data: {}, message: "" }));
    await createMobizonSender({ apiKey: "KEY", fetchImpl: fetchMock }).send("+77011234567", "x");

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(new URLSearchParams(String(init.body)).has("from")).toBe(false);
  });
});

describe("resolveSmsSender", () => {
  test("uses Mobizon when a key is set", () => {
    expect(resolveSmsSender({ MOBIZON_API_KEY: "KEY", NODE_ENV: "production" })?.kind).toBe("mobizon");
  });

  test("falls back to the dev console sender outside production", () => {
    expect(resolveSmsSender({ NODE_ENV: "development" })?.kind).toBe("dev");
  });

  test("returns null in production without a key, so codes are never faked", () => {
    expect(resolveSmsSender({ NODE_ENV: "production" })).toBeNull();
    expect(resolveSmsSender({ NODE_ENV: "production", NEXT_PUBLIC_DEMO_MODE: "0" })).toBeNull();
  });

  test("demo mode shows codes on screen in production until a real key is added", () => {
    expect(resolveSmsSender({ NODE_ENV: "production", NEXT_PUBLIC_DEMO_MODE: "1" })?.kind).toBe("dev");
    expect(resolveSmsSender({ NODE_ENV: "production", NEXT_PUBLIC_DEMO_MODE: "1", MOBIZON_API_KEY: "KEY" })?.kind).toBe(
      "mobizon",
    );
  });
});
