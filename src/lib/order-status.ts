/** Order lifecycle, in the order a normal order moves through it. "cancelled" is terminal. */
export const ORDER_STATUSES = [
  "new",
  "awaiting_payment",
  "paid",
  "purchased",
  "at_warehouse",
  "shipped",
  "arrived",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ACTIVE_FLOW: readonly OrderStatus[] = ORDER_STATUSES.filter(
  (status) => status !== "cancelled",
);

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value);
}

/** Index of the status in the normal flow; -1 for cancelled. */
export function statusStep(status: OrderStatus): number {
  return ACTIVE_FLOW.indexOf(status);
}
