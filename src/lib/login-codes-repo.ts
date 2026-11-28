import "server-only";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "./db";
import { getServerEnv } from "./env";
import {
  CODE_TTL_MS,
  checkCodeAttempt,
  checkIssueAllowed,
  generateCode,
  hashCode,
  type AttemptResult,
  type IssueCheck,
} from "./otp";

const HOUR_MS = 60 * 60 * 1000;

export type IssueResult = { ok: true; code: string } | Exclude<IssueCheck, { ok: true }>;

/** Creates a code for the phone unless the resend cooldown or hourly cap blocks it. */
export async function issueLoginCode(phone: string, now = Date.now()): Promise<IssueResult> {
  const db = getDb();
  const recent = await db
    .select({ createdAt: schema.loginCodes.createdAt })
    .from(schema.loginCodes)
    .where(and(eq(schema.loginCodes.phone, phone), gt(schema.loginCodes.createdAt, new Date(now - HOUR_MS))));

  const allowed = checkIssueAllowed(recent.map((row) => row.createdAt), now);
  if (!allowed.ok) return allowed;

  const code = generateCode();
  await db.insert(schema.loginCodes).values({
    phone,
    codeHash: hashCode(phone, code, getServerEnv().SESSION_SECRET),
    expiresAt: new Date(now + CODE_TTL_MS),
    createdAt: new Date(now),
  });
  return { ok: true, code };
}

export type VerifyResult = AttemptResult | "no_code";

/** Checks the latest unused code for the phone; counts the attempt and consumes the code on success. */
export async function verifyLoginCode(phone: string, code: string, now = Date.now()): Promise<VerifyResult> {
  const db = getDb();
  const [record] = await db
    .select()
    .from(schema.loginCodes)
    .where(and(eq(schema.loginCodes.phone, phone), isNull(schema.loginCodes.consumedAt)))
    .orderBy(desc(schema.loginCodes.createdAt))
    .limit(1);
  if (!record) return "no_code";

  const result = checkCodeAttempt(record, phone, code, now, getServerEnv().SESSION_SECRET);
  if (result === "ok") {
    await db
      .update(schema.loginCodes)
      .set({ consumedAt: new Date(now) })
      .where(eq(schema.loginCodes.id, record.id));
  } else if (result === "invalid") {
    await db
      .update(schema.loginCodes)
      .set({ attempts: sql`${schema.loginCodes.attempts} + 1` })
      .where(eq(schema.loginCodes.id, record.id));
  }
  return result;
}
