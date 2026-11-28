"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { sendLoginCode, signInWithCode, type SendCodeError, type SignInError } from "../phone-auth";
import { createRateLimiter } from "../rate-limit";
import { safeNextPath } from "../safe-path";
import { deleteSession } from "../session";
import { requestCodeSchema, verifyCodeSchema } from "../validation";

const IP_ATTEMPTS_PER_WINDOW = 20;
const IP_WINDOW_MS = 10 * 60 * 1000;
/** Per-instance guard against one IP spraying many phones; per-phone limits live in the database. */
const ipLimiter = createRateLimiter(IP_ATTEMPTS_PER_WINDOW, IP_WINDOW_MS);

export type AuthErrorCode = "invalid_phone" | "invalid_code" | "too_many" | "generic" | SendCodeError | SignInError;

export type RequestCodeResult =
  | { ok: true; phone: string; devCode: string | null }
  | { ok: false; error: AuthErrorCode; retryInSec?: number };

export type VerifyCodeResult = { ok: false; error: AuthErrorCode };

async function isIpAllowed(scope: string): Promise<boolean> {
  const headerList = await headers();
  const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return ipLimiter.take(`${scope}:${ip}`);
}

function localeOrDefault(value: unknown): Locale {
  return isLocale(value) ? value : "ru";
}

/** Step 1: text a login code to the phone. Returns the normalized phone for step 2. */
export async function requestLoginCodeAction(rawPhone: string): Promise<RequestCodeResult> {
  const parsed = requestCodeSchema.safeParse({ phone: rawPhone });
  if (!parsed.success) return { ok: false, error: "invalid_phone" };
  if (!(await isIpAllowed("code"))) return { ok: false, error: "too_many" };

  try {
    const result = await sendLoginCode(parsed.data.phone);
    return result.ok
      ? { ok: true, phone: parsed.data.phone, devCode: result.devCode }
      : { ok: false, error: result.error, retryInSec: result.retryInSec };
  } catch (error: unknown) {
    console.error("requestLoginCode failed", { error });
    return { ok: false, error: "generic" };
  }
}

interface VerifyInput {
  phone: string;
  code: string;
  locale: string;
  next?: string;
}

/** Step 2: check the code, sign in (creating the account on first login) and redirect. */
export async function verifyLoginCodeAction(input: VerifyInput): Promise<VerifyCodeResult> {
  const locale = localeOrDefault(input.locale);
  const parsed = verifyCodeSchema.safeParse({ phone: input.phone, code: input.code });
  if (!parsed.success) return { ok: false, error: "invalid_code" };
  if (!(await isIpAllowed("verify"))) return { ok: false, error: "too_many" };

  let target: string;
  try {
    const result = await signInWithCode(parsed.data.phone, parsed.data.code);
    if (!result.ok) return { ok: false, error: result.error };
    const fallback = result.user.role === "admin" ? "/admin" : `/${locale}/account`;
    target = safeNextPath(input.next, fallback);
  } catch (error: unknown) {
    console.error("verifyLoginCode failed", { error });
    return { ok: false, error: "generic" };
  }
  redirect(target);
}

export async function logoutAction(locale: Locale): Promise<void> {
  await deleteSession();
  redirect(`/${localeOrDefault(locale)}`);
}

/** Signs out and returns to the login form, to enter under another number. */
export async function switchAccountAction(locale: Locale): Promise<void> {
  await deleteSession();
  redirect(`/${localeOrDefault(locale)}/login`);
}
