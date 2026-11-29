"use server";

import { revalidatePath, updateTag } from "next/cache";
import { adminOrderUpdateSchema, bulkStatusSchema, tariffsSchema } from "../admin-validation";
import { requireAdmin } from "../auth";
import { buildStatusSms } from "../notifications";
import type { Order } from "../db/schema";
import { bulkUpdateStatus, setEventSmsStatus, updateOrderByAdmin, type AdminUpdateResult } from "../orders-repo";
import { resolveSmsSender } from "../sms";
import { saveTariffs } from "../settings-repo";
import { TARIFFS_TAG } from "../tariffs-cache";

export interface AdminFormState {
  status: "idle" | "saved" | "error";
  message: string | null;
}

const fieldOf = (formData: FormData, name: string) => formData.get(name) ?? undefined;

export async function updateOrderAction(
  orderId: number,
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const parsed = adminOrderUpdateSchema.safeParse({
    status: fieldOf(formData, "status"),
    weightKg: fieldOf(formData, "weightKg"),
    shippingKzt: fieldOf(formData, "shippingKzt"),
    adminNote: fieldOf(formData, "adminNote"),
    eventNote: fieldOf(formData, "eventNote"),
    paymentUrl: fieldOf(formData, "paymentUrl"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Проверьте поля: вес и доставка должны быть положительными числами, ссылка на оплату должна начинаться с https://." };
  }

  let result: AdminUpdateResult;
  try {
    result = await updateOrderByAdmin(orderId, parsed.data);
  } catch (error: unknown) {
    console.error("updateOrderByAdmin failed", { orderId, error });
    return { status: "error", message: "Не удалось сохранить. Попробуйте ещё раз." };
  }
  if (!result.found) return { status: "error", message: "Заказ не найден" };

  const sms = result.statusChanged && result.eventId !== null ? await notifyCustomer(result.order, result.eventId) : "none";
  revalidatePath(`/admin/orders/${orderId}`);
  return { status: "saved", message: `Сохранено${SMS_NOTE[sms]}` };
}

type SmsOutcome = "sent" | "failed" | "none";

const SMS_NOTE: Readonly<Record<SmsOutcome, string>> = {
  sent: ", клиенту отправлено SMS",
  failed: ", но SMS клиенту не отправилось",
  none: "",
};

/** Texts the customer about the new status when it matters; never fails the save. */
async function notifyCustomer(order: Order, eventId: number): Promise<SmsOutcome> {
  const text = buildStatusSms(order, process.env.NEXT_PUBLIC_SITE_URL ?? "");
  if (!text || !order.contactPhone) return "none"; // no phone: the customer deleted their account

  const sender = resolveSmsSender();
  const outcome = sender ? await sender.send(order.contactPhone, text) : { ok: false as const, error: "SMS not configured" };
  if (!outcome.ok) console.error("status SMS failed", { orderId: order.id, error: outcome.error });
  try {
    await setEventSmsStatus(eventId, outcome.ok ? "sent" : "failed");
  } catch (error: unknown) {
    console.error("setEventSmsStatus failed", { eventId, error });
  }
  return outcome.ok ? "sent" : "failed";
}

/** Moves the selected orders to one status, e.g. a whole batch shipped, and texts each customer. */
export async function bulkStatusAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = bulkStatusSchema.safeParse({ status: formData.get("status"), orderIds: formData.getAll("orderId") });
  if (!parsed.success) return { status: "error", message: "Выберите заказы и статус." };

  let moved: Awaited<ReturnType<typeof bulkUpdateStatus>>;
  try {
    moved = await bulkUpdateStatus(parsed.data.orderIds, parsed.data.status);
  } catch (error: unknown) {
    console.error("bulkUpdateStatus failed", { error });
    return { status: "error", message: "Не удалось обновить заказы. Попробуйте ещё раз." };
  }

  const outcomes: SmsOutcome[] = [];
  for (const { order, eventId } of moved) {
    outcomes.push(await notifyCustomer(order, eventId));
  }
  const sent = outcomes.filter((outcome) => outcome === "sent").length;
  const failed = outcomes.filter((outcome) => outcome === "failed").length;
  revalidatePath("/admin");
  const smsPart = sent || failed ? `. SMS: отправлено ${sent}${failed ? `, не ушло ${failed}` : ""}` : "";
  return { status: "saved", message: `Обновлено заказов: ${moved.length}${smsPart}` };
}

export async function saveTariffsAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();

  const parsed = tariffsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", message: "Проверьте значения: все поля должны быть положительными числами." };
  }

  try {
    await saveTariffs(parsed.data);
    updateTag(TARIFFS_TAG);
    return { status: "saved", message: "Тарифы обновлены" };
  } catch (error: unknown) {
    console.error("saveTariffs failed", { error });
    return { status: "error", message: "Не удалось сохранить. Попробуйте ещё раз." };
  }
}
