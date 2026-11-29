import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "./db";

export type PublicUser = Pick<schema.User, "id" | "name" | "phone" | "role">;

const publicColumns = {
  id: schema.users.id,
  name: schema.users.name,
  phone: schema.users.phone,
  role: schema.users.role,
};

const isActive = isNull(schema.users.deletedAt);

export async function findUserByPhone(phone: string): Promise<PublicUser | null> {
  const [user] = await getDb()
    .select(publicColumns)
    .from(schema.users)
    .where(and(eq(schema.users.phone, phone), isActive))
    .limit(1);
  return user ?? null;
}

/** Null for unknown and deleted accounts, which also ends any session still pointing at one. */
export async function getUserById(id: string): Promise<PublicUser | null> {
  const [user] = await getDb()
    .select(publicColumns)
    .from(schema.users)
    .where(and(eq(schema.users.id, id), isActive))
    .limit(1);
  return user ?? null;
}

export type Profile = PublicUser & Pick<schema.User, "createdAt">;

export async function getProfile(id: string): Promise<Profile | null> {
  const [profile] = await getDb()
    .select({ ...publicColumns, createdAt: schema.users.createdAt })
    .from(schema.users)
    .where(and(eq(schema.users.id, id), isActive))
    .limit(1);
  return profile ?? null;
}

export interface NewUser {
  phone: string;
  name?: string;
  role?: "customer" | "admin";
}

/** Returns null when the phone is already registered. */
export async function createUser(user: NewUser): Promise<PublicUser | null> {
  const [created] = await getDb()
    .insert(schema.users)
    .values(user)
    .onConflictDoNothing({ target: schema.users.phone })
    .returning(publicColumns);
  return created ?? null;
}

/** The account for a verified phone, created on first login. Fills in the name if it was blank. */
export async function findOrCreateUserByPhone(phone: string, name = ""): Promise<PublicUser> {
  const existing = await findUserByPhone(phone);
  if (existing) {
    if (!existing.name && name) {
      await getDb()
        .update(schema.users)
        .set({ name })
        .where(and(eq(schema.users.id, existing.id), eq(schema.users.name, "")));
      return { ...existing, name };
    }
    return existing;
  }
  const created = await createUser({ phone, name });
  if (created) return created;
  const raced = await findUserByPhone(phone); // created concurrently by another request
  if (!raced) throw new Error("User could not be created");
  return raced;
}

/** Returns false when the user no longer exists. */
export async function updateUserName(id: string, name: string): Promise<boolean> {
  const updated = await getDb()
    .update(schema.users)
    .set({ name })
    .where(and(eq(schema.users.id, id), isActive))
    .returning({ id: schema.users.id });
  return updated.length > 0;
}
