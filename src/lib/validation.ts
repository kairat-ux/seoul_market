import { z } from "zod";

const KZ_LOCAL_DIGITS = 10;
const MAX_NAME_LENGTH = 80;
const MAX_TEXT_LENGTH = 1000;
const MAX_URL_LENGTH = 2000;
export const MAX_ITEMS_PER_ORDER = 30;
const MAX_QUANTITY = 99;
const MAX_PRICE_KRW = 100_000_000;

/** Normalizes Kazakhstan numbers (+7 / 8 / bare 10 digits) to +7XXXXXXXXXX; null if invalid. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length === KZ_LOCAL_DIGITS) return `+7${digits}`;
  const hasCountryPrefix = digits.length === KZ_LOCAL_DIGITS + 1 && /^[78]/.test(digits);
  if (!hasCountryPrefix) return null;
  if (digits.startsWith("8") && input.trim().startsWith("+")) return null;
  return `+7${digits.slice(1)}`;
}

const phoneSchema = z
  .string()
  .transform((value, ctx) => {
    const phone = normalizePhone(value);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "invalid_phone" });
      return z.NEVER;
    }
    return phone;
  });

const nameSchema = z.string().trim().min(1, "required").max(MAX_NAME_LENGTH);

const optionalText = z
  .string()
  .trim()
  .max(MAX_TEXT_LENGTH)
  .nullish()
  .transform((value) => (value ? value : null));

const httpUrl = z
  .string()
  .trim()
  .max(MAX_URL_LENGTH)
  .refine((value) => {
    try {
      const { protocol } = new URL(value);
      return protocol === "https:" || protocol === "http:";
    } catch {
      return false;
    }
  }, "invalid_url");

const optionalHttpUrl = z
  .union([httpUrl, z.literal(""), z.null(), z.undefined()])
  .transform((value) => (value ? value : null));

export const requestCodeSchema = z.object({ phone: phoneSchema });

export const verifyCodeSchema = z.object({
  phone: phoneSchema,
  code: z
    .string()
    .transform((value) => value.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "invalid_code")),
});

export const orderItemSchema = z.object({
  url: httpUrl,
  title: z.string().trim().min(1, "required").max(300),
  imageUrl: optionalHttpUrl,
  options: optionalText,
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
  priceKrw: z.number().int().min(1).max(MAX_PRICE_KRW),
});

export const orderInputSchema = z.object({
  contactName: nameSchema,
  contactPhone: phoneSchema,
  city: z.string().trim().min(1, "required").max(MAX_NAME_LENGTH),
  address: optionalText,
  comment: optionalText,
  items: z.array(orderItemSchema).min(1, "no_items").max(MAX_ITEMS_PER_ORDER),
});

export const MAX_ADDRESS_LENGTH = 200;

export const addressInputSchema = z.object({
  city: z.string().trim().min(1, "required").max(MAX_NAME_LENGTH),
  address: z.string().trim().min(1, "required").max(MAX_ADDRESS_LENGTH),
});

export type OrderItemInput = z.infer<typeof orderItemSchema>;
export type OrderInput = z.infer<typeof orderInputSchema>;
