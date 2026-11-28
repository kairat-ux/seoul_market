import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { Tariffs } from "./pricing";

const SETTINGS_ID = 1;

/** Starting values until the owner sets real ones in the admin panel. */
export const DEFAULT_TARIFFS: Tariffs = {
  krwToKzt: 0.37,
  usdToKzt: 520,
  serviceFeePercent: 10,
  minServiceFeeKzt: 5000,
  koreaShippingKrw: 3000,
  shippingUsdPerKg: 10,
};

function toTariffs(row: schema.SettingsRow): Tariffs {
  return {
    krwToKzt: Number(row.krwToKzt),
    usdToKzt: Number(row.usdToKzt),
    serviceFeePercent: Number(row.serviceFeePercent),
    minServiceFeeKzt: row.minServiceFeeKzt,
    koreaShippingKrw: row.koreaShippingKrw,
    shippingUsdPerKg: Number(row.shippingUsdPerKg),
  };
}

function toRow(tariffs: Tariffs) {
  return {
    krwToKzt: String(tariffs.krwToKzt),
    usdToKzt: String(tariffs.usdToKzt),
    serviceFeePercent: String(tariffs.serviceFeePercent),
    minServiceFeeKzt: tariffs.minServiceFeeKzt,
    koreaShippingKrw: tariffs.koreaShippingKrw,
    shippingUsdPerKg: String(tariffs.shippingUsdPerKg),
  };
}

export async function getTariffs(): Promise<Tariffs> {
  const row = await getDb().query.settings.findFirst({ where: eq(schema.settings.id, SETTINGS_ID) });
  return row ? toTariffs(row) : DEFAULT_TARIFFS;
}

export async function saveTariffs(tariffs: Tariffs): Promise<void> {
  const values = { ...toRow(tariffs), updatedAt: new Date() };
  await getDb()
    .insert(schema.settings)
    .values({ id: SETTINGS_ID, ...values })
    .onConflictDoUpdate({ target: schema.settings.id, set: values });
}
