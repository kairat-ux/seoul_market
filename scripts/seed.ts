/**
 * Creates the default tariffs row and the first admin (ADMIN_PHONE). The admin signs in with an
 * SMS code like everyone else. Safe to run repeatedly: an existing user is promoted to admin.
 */
import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/lib/db/schema";
import { normalizePhone } from "../src/lib/validation";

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

    const phone = normalizePhone(requireEnv("ADMIN_PHONE"));
    if (!phone) throw new Error("ADMIN_PHONE is not a valid +7 phone number");

    const existing = await db.query.users.findFirst({ where: eq(schema.users.phone, phone) });
    if (existing) {
      await db.update(schema.users).set({ role: "admin" }).where(eq(schema.users.id, existing.id));
      process.stdout.write(`Admin: ${phone} already exists, role set to admin\n`);
    } else {
      await db.insert(schema.users).values({ phone, name: "Admin", role: "admin" });
      process.stdout.write(`Admin: created ${phone}\n`);
    }
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`Seed failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
