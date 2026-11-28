import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getServerEnv } from "../env";
import * as schema from "./schema";

const MAX_CONNECTIONS = 5;

type Database = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as { seoulMarketDb?: Database };

function createDb(): Database {
  const client = postgres(getServerEnv().DATABASE_URL, {
    max: MAX_CONNECTIONS,
    prepare: false, // required for transaction-mode poolers (Neon, Supabase)
  });
  return drizzle(client, { schema });
}

/** Lazily created so a missing DATABASE_URL fails at request time with a clear message, not at build. */
export function getDb(): Database {
  if (!globalForDb.seoulMarketDb) {
    globalForDb.seoulMarketDb = createDb();
  }
  return globalForDb.seoulMarketDb;
}

export { schema };
