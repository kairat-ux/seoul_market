import { formatKzt, formatPhone, formatWeight } from "./format";
import type { OrderStatus } from "./order-status";

const HOUR_MS = 60 * 60 * 1000;

/** How long an order may sit in a status where the next move is ours before it is flagged. */
const STALE_AFTER_MS: Partial<Record<OrderStatus, number>> = {
  new: 2 * HOUR_MS,
  paid: 48 * HOUR_MS,
};

interface AttentionInput {
  status: OrderStatus;
  updatedAt: Date;
}

export function needsAttention(order: AttentionInput, now = Date.now()): boolean {
  const limit = STALE_AFTER_MS[order.status];
  return limit !== undefined && now - order.updatedAt.getTime() > limit;
}

interface TemplateInput {
  payNowKzt: number;
  shippingKzt: number | null;
  weightKg: string | null;
  contactPhone: string;
}

export interface NoteTemplate {
  /** Status the message usually goes with; the form switches to it. */
  status: OrderStatus;
  label: string;
  text: string;
}

/** Ready-made customer messages for the common steps, so the manager doesn't retype them. */
export function buildNoteTemplates(order: TemplateInput): NoteTemplate[] {
  const weight = order.weightKg === null ? null : Number(order.weightKg);
  const weighed = [
    weight !== null && weight > 0 ? `вес ${formatWeight(weight)} кг` : null,
    order.shippingKzt !== null ? `доставка при получении ${formatKzt(order.shippingKzt)}` : null,
  ].filter(Boolean);

  return [
    {
      status: "awaiting_payment",
      label: "Счёт выставлен",
      text: `Счёт на ${formatKzt(order.payNowKzt)} отправлен в Kaspi на номер ${formatPhone(order.contactPhone)}. После оплаты сразу выкупим товар.`,
    },
    {
      status: "at_warehouse",
      label: "На складе",
      text: `Товар на складе в Сеуле, проверили: всё совпадает с заказом.${weighed.length ? ` ${weighed.join(", ")}.` : ""}`,
    },
    {
      status: "arrived",
      label: "Можно забирать",
      text: "Заказ прибыл в Алматы, можно забирать в пункте выдачи.",
    },
    {
      status: "cancelled",
      label: "Нет в наличии",
      text: "К сожалению, товара не оказалось в наличии. Вернём деньги в течение 14 рабочих дней тем же способом оплаты.",
    },
  ];
}
