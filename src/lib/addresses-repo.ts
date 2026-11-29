import "server-only";
import { and, asc, count, desc, eq } from "drizzle-orm";
import { getDb, schema } from "./db";

export const MAX_ADDRESSES = 5;

export type SavedAddress = Pick<schema.Address, "id" | "city" | "address" | "isDefault">;

export interface AddressInput {
  city: string;
  address: string;
}

const publicColumns = {
  id: schema.addresses.id,
  city: schema.addresses.city,
  address: schema.addresses.address,
  isDefault: schema.addresses.isDefault,
};

const ownedBy = (userId: string, id: number) =>
  and(eq(schema.addresses.userId, userId), eq(schema.addresses.id, id));

/** The default address first, then the rest in the order they were added. */
export async function listAddresses(userId: string): Promise<SavedAddress[]> {
  return getDb()
    .select(publicColumns)
    .from(schema.addresses)
    .where(eq(schema.addresses.userId, userId))
    .orderBy(desc(schema.addresses.isDefault), asc(schema.addresses.id));
}

export async function getDefaultAddress(userId: string): Promise<SavedAddress | null> {
  const [address] = await getDb()
    .select(publicColumns)
    .from(schema.addresses)
    .where(and(eq(schema.addresses.userId, userId), eq(schema.addresses.isDefault, true)))
    .limit(1);
  return address ?? null;
}

/** The first address a user saves becomes the default. */
export async function addAddress(userId: string, input: AddressInput): Promise<"added" | "limit"> {
  return getDb().transaction(async (tx) => {
    const [{ total }] = await tx
      .select({ total: count() })
      .from(schema.addresses)
      .where(eq(schema.addresses.userId, userId));
    if (total >= MAX_ADDRESSES) return "limit";
    await tx.insert(schema.addresses).values({ userId, ...input, isDefault: total === 0 });
    return "added";
  });
}

/** Returns false when the address is not this user's. */
export async function setDefaultAddress(userId: string, id: number): Promise<boolean> {
  return getDb().transaction(async (tx) => {
    const [target] = await tx.select({ id: schema.addresses.id }).from(schema.addresses).where(ownedBy(userId, id));
    if (!target) return false;
    await tx.update(schema.addresses).set({ isDefault: false }).where(eq(schema.addresses.userId, userId));
    await tx.update(schema.addresses).set({ isDefault: true }).where(ownedBy(userId, id));
    return true;
  });
}

/** Returns false when the address is not this user's. Removing the default promotes the oldest one left. */
export async function removeAddress(userId: string, id: number): Promise<boolean> {
  return getDb().transaction(async (tx) => {
    const [removed] = await tx
      .delete(schema.addresses)
      .where(ownedBy(userId, id))
      .returning({ isDefault: schema.addresses.isDefault });
    if (!removed) return false;
    if (!removed.isDefault) return true;
    const [next] = await tx
      .select({ id: schema.addresses.id })
      .from(schema.addresses)
      .where(eq(schema.addresses.userId, userId))
      .orderBy(asc(schema.addresses.id))
      .limit(1);
    if (next) await tx.update(schema.addresses).set({ isDefault: true }).where(eq(schema.addresses.id, next.id));
    return true;
  });
}
