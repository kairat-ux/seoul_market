"use server";

import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getCurrentUser } from "../auth";
import { createOrder } from "../orders-repo";
import { sendLoginCode, signInWithCode, type SendCodeError, type SignInError } from "../phone-auth";
import { createRateLimiter } from "../rate-limit";
import { getTariffs } from "../settings-repo";
import type { PublicUser } from "../users-repo";
import { orderInputSchema, type OrderInput } from "../validation";

const ORDERS_PER_WINDOW = 10;
const ORDER_WINDOW_MS = 10 * 60 * 1000;
const orderLimiter = createRateLimiter(ORDERS_PER_WINDOW, ORDER_WINDOW_MS);

export type OrderErrorCode = "no_items" | "consent" | "invalid" | "generic" | SendCodeError | SignInError;

export type SubmitOrderResult =
  | { status: "error"; error: OrderErrorCode }
  | { status: "code_sent"; phone: string; devCode: string | null };

interface SubmitOrderInput {
  locale: string;
  order: unknown;
  hasConsent: boolean;
  /** SMS code; only needed when the visitor is not signed in. */
  code?: string;
}

type Validated = { ok: true; data: OrderInput } | { ok: false; error: OrderErrorCode };

function validate(order: unknown, hasConsent: boolean): Validated {
  if (!hasConsent) return { ok: false, error: "consent" };
  const parsed = orderInputSchema.safeParse(order);
  if (parsed.success) return { ok: true, data: parsed.data };
  const isEmpty = parsed.error.issues.some((issue) => issue.message === "no_items");
  return { ok: false, error: isEmpty ? "no_items" : "invalid" };
}

/**
 * Guests can build an order without an account. On submit they confirm the contact phone with an
 * SMS code; that signs them in (creating the account) and the order is saved. Prices are always
 * recomputed on the server from the current tariffs.
 */
export async function submitOrderAction(input: SubmitOrderInput): Promise<SubmitOrderResult> {
  const locale = isLocale(input.locale) ? input.locale : "ru";
  const validated = validate(input.order, input.hasConsent);
  if (!validated.ok) return { status: "error", error: validated.error };
  const order = validated.data;

  let user: PublicUser | null = await getCurrentUser();
  if (!user) {
    if (!input.code) {
      const sent = await sendLoginCode(order.contactPhone);
      return sent.ok
        ? { status: "code_sent", phone: order.contactPhone, devCode: sent.devCode }
        : { status: "error", error: sent.error };
    }
    const signIn = await signInWithCode(order.contactPhone, input.code, order.contactName);
    if (!signIn.ok) return { status: "error", error: signIn.error };
    user = signIn.user;
  }

  if (!orderLimiter.take(user.id)) return { status: "error", error: "generic" };

  let orderId: number;
  try {
    orderId = await createOrder(user.id, order, await getTariffs());
  } catch (error: unknown) {
    console.error("createOrder failed", { userId: user.id, error });
    return { status: "error", error: "generic" };
  }
  redirect(`/${locale}/account/orders/${orderId}?created=1`);
}
