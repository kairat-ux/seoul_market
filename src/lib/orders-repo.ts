import "server-only";
import { and, count, desc, eq, ilike, inArray, ne, or, type SQL } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { OrderStatus } from "./order-status";
import { calculateOrderPrice, type Tariffs } from "./pricing";
import type { OrderInput } from "./validation";

export interface OrderWithDetails extends schema.Order {
  items: schema.OrderItem[];
  events: schema.OrderEvent[];
}

const ADMIN_PAGE_SIZE = 100;

export async function createOrder(
  userId: string,
  input: OrderInput,
  tariffs: Tariffs,
): Promise<number> {
  const price = calculateOrderPrice(input.items, tariffs);

  return getDb().transaction(async (tx) => {
    const [order] = await tx
      .insert(schema.orders)
      .values({
        userId,
        contactName: input.contactName,
        contactPhone: input.contactPhone,
        city: input.city,
        address: input.address,
        comment: input.comment,
        itemsTotalKrw: price.itemsTotalKrw,
        krwToKzt: String(tariffs.krwToKzt),
        goodsKzt: price.goodsKzt,
        serviceFeeKzt: price.serviceFeeKzt,
        payNowKzt: price.payNowKzt,
      })
      .returning({ id: schema.orders.id });

    await tx.insert(schema.orderItems).values(
      input.items.map((item) => ({ ...item, orderId: order.id })),
    );
    await tx.insert(schema.orderEvents).values({ orderId: order.id, status: "new" });
    return order.id;
  });
}

async function withDetails(orders: schema.Order[]): Promise<OrderWithDetails[]> {
  if (orders.length === 0) return [];
  const ids = orders.map((order) => order.id);
  const db = getDb();
  const [items, events] = await Promise.all([
    db.select().from(schema.orderItems).where(inArray(schema.orderItems.orderId, ids)),
    db
      .select()
      .from(schema.orderEvents)
      .where(inArray(schema.orderEvents.orderId, ids))
      .orderBy(schema.orderEvents.createdAt),
  ]);
  return orders.map((order) => ({
    ...order,
    items: items.filter((item) => item.orderId === order.id),
    events: events.filter((event) => event.orderId === order.id),
  }));
}

export async function listOrdersForUser(userId: string): Promise<OrderWithDetails[]> {
  const orders = await getDb()
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.userId, userId))
    .orderBy(desc(schema.orders.createdAt));
  return withDetails(orders);
}

/** Scoped by owner so one customer can never open another customer's order. */
export async function getOrderForUser(
  orderId: number,
  userId: string,
): Promise<OrderWithDetails | null> {
  const orders = await getDb()
    .select()
    .from(schema.orders)
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.userId, userId)))
    .limit(1);
  const [order] = await withDetails(orders);
  return order ?? null;
}

export interface AdminOrderFilter {
  status?: OrderStatus;
  /** Order number, phone digits or part of the customer's name. */
  query?: string;
}

const MAX_ORDER_ID_DIGITS = 9;
const MIN_PHONE_DIGITS = 4;

function searchCondition(query: string): SQL | undefined {
  const text = query.trim();
  if (!text) return undefined;
  const digits = text.replace(/\D/g, "");
  const conditions: SQL[] = [ilike(schema.orders.contactName, `%${text.replace(/[%_\\]/g, "\\$&")}%`)];
  if (digits && digits.length <= MAX_ORDER_ID_DIGITS && /^#?\d+$/.test(text)) {
    conditions.push(eq(schema.orders.id, Number(digits)));
  }
  if (digits.length >= MIN_PHONE_DIGITS) conditions.push(ilike(schema.orders.contactPhone, `%${digits}%`));
  return or(...conditions);
}

export async function listOrdersForAdmin(filter: AdminOrderFilter = {}): Promise<OrderWithDetails[]> {
  const conditions = [
    filter.status ? eq(schema.orders.status, filter.status) : undefined,
    filter.query ? searchCondition(filter.query) : undefined,
  ].filter((condition): condition is SQL => condition !== undefined);

  const orders = await getDb()
    .select()
    .from(schema.orders)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.orders.createdAt))
    .limit(ADMIN_PAGE_SIZE);
  return withDetails(orders);
}

/** Number of orders in each status, for the filter chips. */
export async function countOrdersByStatus(): Promise<Partial<Record<OrderStatus, number>>> {
  const rows = await getDb()
    .select({ status: schema.orders.status, total: count() })
    .from(schema.orders)
    .groupBy(schema.orders.status);
  return Object.fromEntries(rows.map((row) => [row.status, row.total]));
}

export async function getOrderById(orderId: number): Promise<OrderWithDetails | null> {
  const orders = await getDb()
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.id, orderId))
    .limit(1);
  const [order] = await withDetails(orders);
  return order ?? null;
}

export interface AdminOrderUpdate {
  status: OrderStatus;
  weightKg: number | null;
  shippingKzt: number | null;
  adminNote: string | null;
  eventNote: string | null;
  paymentUrl?: string | null;
}

export type AdminUpdateResult =
  | { found: false }
  | { found: true; statusChanged: boolean; eventId: number | null; order: schema.Order };

/** Updates an order; a status change (or a note) is appended to the customer-visible timeline. */
export async function updateOrderByAdmin(orderId: number, update: AdminOrderUpdate): Promise<AdminUpdateResult> {
  return getDb().transaction(async (tx) => {
    const [current] = await tx
      .select({ status: schema.orders.status })
      .from(schema.orders)
      .where(eq(schema.orders.id, orderId))
      .limit(1);
    if (!current) return { found: false };

    const [order] = await tx
      .update(schema.orders)
      .set({
        status: update.status,
        weightKg: update.weightKg === null ? null : String(update.weightKg),
        shippingKzt: update.shippingKzt,
        adminNote: update.adminNote,
        ...(update.paymentUrl !== undefined ? { paymentUrl: update.paymentUrl } : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.orders.id, orderId))
      .returning();

    const statusChanged = current.status !== update.status;
    if (!statusChanged && !update.eventNote) return { found: true, statusChanged, eventId: null, order };

    const [event] = await tx
      .insert(schema.orderEvents)
      .values({ orderId, status: update.status, note: update.eventNote })
      .returning({ id: schema.orderEvents.id });
    return { found: true, statusChanged, eventId: event.id, order };
  });
}

/**
 * Moves several orders to one status (e.g. a whole batch shipped). Orders already in that status
 * are skipped. Returns the orders that changed, with their new timeline event, for notifications.
 */
export async function bulkUpdateStatus(
  orderIds: readonly number[],
  status: OrderStatus,
): Promise<Array<{ order: schema.Order; eventId: number }>> {
  if (orderIds.length === 0) return [];
  return getDb().transaction(async (tx) => {
    const changed = await tx
      .update(schema.orders)
      .set({ status, updatedAt: new Date() })
      .where(and(inArray(schema.orders.id, [...orderIds]), ne(schema.orders.status, status)))
      .returning();
    if (changed.length === 0) return [];
    const events = await tx
      .insert(schema.orderEvents)
      .values(changed.map((order) => ({ orderId: order.id, status })))
      .returning({ id: schema.orderEvents.id, orderId: schema.orderEvents.orderId });
    const eventIdByOrder = new Map(events.map((event) => [event.orderId, event.id]));
    return changed.flatMap((order) => {
      const eventId = eventIdByOrder.get(order.id);
      return eventId === undefined ? [] : [{ order, eventId }];
    });
  });
}

export async function setEventSmsStatus(eventId: number, smsStatus: "sent" | "failed" | "skipped"): Promise<void> {
  await getDb().update(schema.orderEvents).set({ smsStatus }).where(eq(schema.orderEvents.id, eventId));
}
