import { describe, expect, test } from "vitest";
import {
  CODE_TTL_MS,
  MAX_ATTEMPTS,
  RESEND_COOLDOWN_MS,
  checkIssueAllowed,
  checkCodeAttempt,
  generateCode,
  hashCode,
} from "./otp";

const SECRET = "test-secret";
const NOW = new Date("2026-12-01T10:00:00Z").getTime();

describe("generateCode", () => {
  test("returns six digits, keeping leading zeros", () => {
    expect(generateCode(() => 42)).toBe("000042");
    expect(generateCode()).toMatch(/^\d{6}$/);
  });
});

describe("hashCode", () => {
  test("binds the code to the phone and the secret", () => {
    const base = hashCode("+77010000001", "123456", SECRET);

    expect(base).toBe(hashCode("+77010000001", "123456", SECRET));
    expect(base).not.toBe(hashCode("+77010000002", "123456", SECRET));
    expect(base).not.toBe(hashCode("+77010000001", "123456", "other"));
    expect(base).not.toContain("123456");
  });
});

describe("checkIssueAllowed", () => {
  test("allows the first code", () => {
    expect(checkIssueAllowed([], NOW)).toEqual({ ok: true });
  });

  test("enforces a cooldown between codes", () => {
    const result = checkIssueAllowed([new Date(NOW - 20_000)], NOW);

    expect(result).toEqual({ ok: false, reason: "cooldown", retryInSec: (RESEND_COOLDOWN_MS - 20_000) / 1000 });
  });

  test("caps codes per hour", () => {
    const sent = Array.from({ length: 5 }, (_, i) => new Date(NOW - (i + 2) * 5 * 60_000));

    expect(checkIssueAllowed(sent, NOW)).toMatchObject({ ok: false, reason: "hourly_limit" });
  });

  test("ignores codes older than an hour", () => {
    const old = Array.from({ length: 5 }, () => new Date(NOW - 2 * 60 * 60_000));

    expect(checkIssueAllowed(old, NOW)).toEqual({ ok: true });
  });
});

describe("checkCodeAttempt", () => {
  const record = {
    codeHash: hashCode("+77010000001", "123456", SECRET),
    attempts: 0,
    expiresAt: new Date(NOW + CODE_TTL_MS),
    consumedAt: null,
  };
  const check = (overrides: Partial<typeof record>, code = "123456") =>
    checkCodeAttempt({ ...record, ...overrides }, "+77010000001", code, NOW, SECRET);

  test("accepts the right code, ignoring spaces", () => {
    expect(check({})).toBe("ok");
    expect(check({}, " 123 456 ")).toBe("ok");
  });

  test("rejects a wrong code", () => {
    expect(check({}, "654321")).toBe("invalid");
  });

  test("rejects expired, used and over-attempted codes even when correct", () => {
    expect(check({ expiresAt: new Date(NOW - 1) })).toBe("expired");
    expect(check({ consumedAt: new Date(NOW - 1000) as unknown as null })).toBe("expired");
    expect(check({ attempts: MAX_ATTEMPTS })).toBe("too_many");
  });
});
