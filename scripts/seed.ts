/**
 * Creates the default tariffs row and syncs admins with ADMIN_PHONE (one number or a comma-separated
 * list): those numbers become admins, every other admin is set back to customer. Admins sign in with
 * an SMS code like everyone else. Safe to run repeatedly.
 */
import { config } from "dotenv";
import { and, eq, notInArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/lib/db/schema";
import { parseAdminPhones } from "../src/lib/admin-phones";

config({ path: ".env.local" });
config();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

async function main(): Promise<void> {
  const client = postgres(requireEnv("DATABASE_URL"), { max: 1, prepare: false });
  const db = drizzle(client, { schema });

  try {
    await db
      .insert(schema.settings)
      .values({
        id: 1,
        krwToKzt: "0.37",
        usdToKzt: "520",
        serviceFeePercent: "10",
        minServiceFeeKzt: 5000,
        koreaShippingKrw: 3000,
        shippingUsdPerKg: "10",
      })
      .onConflictDoNothing();
    process.stdout.write("Tariffs: ok\n");

    const phones = parseAdminPhones(requireEnv("ADMIN_PHONE"));
    const demoted = await db
      .update(schema.users)
      .set({ role: "customer" })
      .where(and(eq(schema.users.role, "admin"), notInArray(schema.users.phone, phones)))
      .returning({ phone: schema.users.phone });
    demoted.forEach(({ phone }) => process.stdout.write(`Admin: ${phone} is no longer in ADMIN_PHONE, set to customer\n`));

    for (const phone of phones) {
      await db
        .insert(schema.users)
        .values({ phone, name: "Admin", role: "admin" })
        .onConflictDoUpdate({ target: schema.users.phone, set: { role: "admin" } });
      process.stdout.write(`Admin: ${phone}\n`);
    }
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`Seed failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
