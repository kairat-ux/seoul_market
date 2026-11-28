import "server-only";
import { issueLoginCode, verifyLoginCode } from "./login-codes-repo";
import { createSession } from "./session";
import { resolveSmsSender } from "./sms";
import { findOrCreateUserByPhone, type PublicUser } from "./users-repo";

export type SendCodeError = "cooldown" | "hourly_limit" | "sms_unavailable";

export type SendCodeResult =
  | { ok: true; devCode: string | null }
  | { ok: false; error: SendCodeError; retryInSec?: number };

/**
 * Issues a code and texts it. In development without an SMS key the code is also returned
 * (devCode) so the flow can be tested; this never happens in production.
 */
export async function sendLoginCode(phone: string): Promise<SendCodeResult> {
  const sender = resolveSmsSender();
  if (!sender) {
    console.error("SMS is not configured: set MOBIZON_API_KEY");
    return { ok: false, error: "sms_unavailable" };
  }

  const issued = await issueLoginCode(phone);
  if (!issued.ok) return { ok: false, error: issued.reason, retryInSec: issued.retryInSec };

  const sent = await sender.send(phone, `Seoul Market: код для входа ${issued.code}. Никому его не сообщайте.`);
  if (!sent.ok) {
    console.error("login code SMS failed", { error: sent.error });
    return { ok: false, error: "sms_unavailable" };
  }
  return { ok: true, devCode: sender.kind === "dev" ? issued.code : null };
}

export type SignInError = "invalid_code" | "expired_code" | "too_many";

export type SignInResult = { ok: true; user: PublicUser } | { ok: false; error: SignInError };

/** Verifies the code, finds or creates the account and starts a session. */
export async function signInWithCode(phone: string, code: string, name?: string): Promise<SignInResult> {
  const verdict = await verifyLoginCode(phone, code);
  if (verdict === "invalid") return { ok: false, error: "invalid_code" };
  if (verdict === "too_many") return { ok: false, error: "too_many" };
  if (verdict !== "ok") return { ok: false, error: "expired_code" };

  const user = await findOrCreateUserByPhone(phone, name?.trim() ?? "");
  await createSession({ userId: user.id, role: user.role });
  return { ok: true, user };
}
