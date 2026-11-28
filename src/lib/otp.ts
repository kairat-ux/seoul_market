import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const CODE_LENGTH = 6;
export const CODE_TTL_MS = 5 * 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_MS = 60 * 1000;
export const MAX_CODES_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;
const CODE_SPACE = 10 ** CODE_LENGTH;

export function generateCode(random: (max: number) => number = randomInt): string {
  return String(random(CODE_SPACE)).padStart(CODE_LENGTH, "0");
}

/** HMAC of phone + code, so a leaked table reveals nothing and a code works for one phone only. */
export function hashCode(phone: string, code: string, secret: string): string {
  return createHmac("sha256", secret).update(`${phone}:${code}`).digest("hex");
}

export type IssueCheck =
  | { ok: true }
  | { ok: false; reason: "cooldown"; retryInSec: number }
  | { ok: false; reason: "hourly_limit"; retryInSec: number };

/** Decides whether a new code may be sent, given when earlier codes for this phone were sent. */
export function checkIssueAllowed(sentAt: readonly Date[], now: number): IssueCheck {
  const recent = sentAt.map((date) => date.getTime()).filter((time) => now - time < HOUR_MS);
  if (recent.length === 0) return { ok: true };

  const latest = Math.max(...recent);
  if (now - latest < RESEND_COOLDOWN_MS) {
    return { ok: false, reason: "cooldown", retryInSec: Math.ceil((RESEND_COOLDOWN_MS - (now - latest)) / 1000) };
  }
  if (recent.length >= MAX_CODES_PER_HOUR) {
    const oldest = Math.min(...recent);
    return { ok: false, reason: "hourly_limit", retryInSec: Math.ceil((HOUR_MS - (now - oldest)) / 1000) };
  }
  return { ok: true };
}

export interface StoredCode {
  codeHash: string;
  attempts: number;
  expiresAt: Date;
  consumedAt: Date | null;
}

export type AttemptResult = "ok" | "invalid" | "expired" | "too_many";

export function checkCodeAttempt(
  record: StoredCode,
  phone: string,
  rawCode: string,
  now: number,
  secret: string,
): AttemptResult {
  if (record.consumedAt || record.expiresAt.getTime() <= now) return "expired";
  if (record.attempts >= MAX_ATTEMPTS) return "too_many";

  const expected = Buffer.from(record.codeHash, "hex");
  const actual = Buffer.from(hashCode(phone, rawCode.replace(/\s/g, ""), secret), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? "ok" : "invalid";
}
