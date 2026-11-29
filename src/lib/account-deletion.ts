import "server-only";
import { and, count, eq, isNull, notInArray } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { OrderStatus } from "./order-status";

const FINISHED_STATUSES: OrderStatus[] = ["delivered", "cancelled"];

export type DeleteAccountResult = "deleted" | "active_orders" | "admin" | "not_found";

/**
 * Deletes a customer's account at their request. Orders stay for accounting, stripped of the name,
 * phone, address and comment. The user row is kept as a tombstone (orders point to it) with its phone
 * replaced, so the same number signs up as a new customer. Refused while an order is in progress,
 * since the manager still needs to reach the customer, and for admins, who are managed via ADMIN_PHONE.
 */
export async function deleteAccount(userId: string): Promise<DeleteAccountResult> {
  return getDb().transaction(async (tx) => {
    const [user] = await tx
      .select({ role: schema.users.role })
      .from(schema.users)
      .where(and(eq(schema.users.id, userId), isNull(schema.users.deletedAt)));
    if (!user) return "not_found";
    if (user.role === "admin") return "admin";

    const [{ active }] = await tx
      .select({ active: count() })
      .from(schema.orders)
      .where(and(eq(schema.orders.userId, userId), notInArray(schema.orders.status, FINISHED_STATUSES)));
    if (active > 0) return "active_orders";

    await tx.delete(schema.addresses).where(eq(schema.addresses.userId, userId));
    await tx
      .update(schema.orders)
      .set({ contactName: "", contactPhone: "", address: null, comment: null })
      .where(eq(schema.orders.userId, userId));
    await tx
      .update(schema.users)
      .set({ phone: `deleted:${userId}`, name: "", deletedAt: new Date() })
      .where(eq(schema.users.id, userId));
    return "deleted";
  });
}
