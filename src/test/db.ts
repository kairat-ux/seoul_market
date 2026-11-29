import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

/** Empties all tables between tests. */
export async function resetDatabase(): Promise<void> {
  await getDb().execute(
    sql`truncate table order_events, order_items, orders, addresses, login_codes, users, settings restart identity cascade`,
  );
}
