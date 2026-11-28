import { formatKzt } from "./format";
import type { OrderStatus } from "./order-status";

export interface NotifiableOrder {
  id: number;
  status: OrderStatus;
  payNowKzt: number;
  shippingKzt: number | null;
}

/**
 * SMS text for statuses where the customer has to act or would want to know right away.
 * Kept short (each Cyrillic SMS segment is 70 characters). Null means "don't text".
 */
export function buildStatusSms(order: NotifiableOrder, siteUrl: string): string | null {
  const link = siteUrl ? ` ${siteUrl.replace(/\/$/, "")}/ru/account/orders/${order.id}` : "";
  const prefix = `Seoul Market: заказ №${order.id}`;

  switch (order.status) {
    case "awaiting_payment":
      return `${prefix} ждёт оплаты, ${formatKzt(order.payNowKzt)}. Счёт в Kaspi.${link}`;
    case "at_warehouse": {
      const shipping = order.shippingKzt === null ? "" : `, доставка при получении ${formatKzt(order.shippingKzt)}`;
      return `${prefix} на складе в Сеуле${shipping}.${link}`;
    }
    case "arrived":
      return `${prefix} прибыл в Алматы, можно забирать.${link}`;
    case "cancelled":
      return `${prefix} отменён. Вопросы: WhatsApp.${link}`;
    default:
      return null;
  }
}
