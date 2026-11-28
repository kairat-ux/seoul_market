import { z } from "zod";
import { ORDER_STATUSES } from "./order-status";

const MAX_NOTE_LENGTH = 2000;
const MAX_PERCENT = 100;

/** Form number: "1,25" → 1.25, "" → undefined, garbage → NaN (fails validation). */
function toNumber(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  const text = String(value).replace(/\s/g, "").replace(",", ".");
  return text === "" ? undefined : Number(text);
}

const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess(toNumber, schema.optional()).transform((value) => value ?? null);

const requiredNumber = (schema: z.ZodNumber) => z.preprocess(toNumber, schema);

const optionalNote = z
  .string()
  .max(MAX_NOTE_LENGTH)
  .nullish()
  .transform((value) => value?.trim() || null);

/** Optional https link (Kaspi payment page); blank → null. */
const optionalHttpsUrl = z
  .string()
  .max(2000)
  .nullish()
  .transform((value) => value?.trim() || null)
  .refine((value) => {
    if (value === null) return true;
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, "invalid_url");

export const adminOrderUpdateSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  weightKg: optionalNumber(z.number().positive().max(1000)),
  shippingKzt: optionalNumber(z.number().int().min(0).max(100_000_000)),
  adminNote: optionalNote,
  eventNote: optionalNote,
  paymentUrl: optionalHttpsUrl,
});

const MAX_BULK_ORDERS = 200;

export const bulkStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  orderIds: z
    .array(z.coerce.number().int().positive())
    .min(1)
    .max(MAX_BULK_ORDERS)
    .transform((ids) => [...new Set(ids)]),
});

export const tariffsSchema = z.object({
  krwToKzt: requiredNumber(z.number().positive().max(100)),
  usdToKzt: requiredNumber(z.number().positive().max(10_000)),
  serviceFeePercent: requiredNumber(z.number().min(0).max(MAX_PERCENT)),
  minServiceFeeKzt: requiredNumber(z.number().int().min(0)),
  koreaShippingKrw: requiredNumber(z.number().int().min(0)),
  shippingUsdPerKg: requiredNumber(z.number().positive().max(1000)),
});

export type AdminOrderUpdateInput = z.infer<typeof adminOrderUpdateSchema>;
