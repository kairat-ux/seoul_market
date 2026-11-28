import { normalizePhone } from "./validation";

/**
 * ADMIN_PHONE may hold one number or several separated by commas. These are the only admins:
 * the seed demotes everyone else, so changing the variable really changes who has access.
 */
export function parseAdminPhones(raw: string): string[] {
  const parts = raw.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) throw new Error("ADMIN_PHONE is empty");
  const phones = parts.map((part) => {
    const phone = normalizePhone(part);
    if (!phone) throw new Error(`ADMIN_PHONE has an invalid number: ${part}`);
    return phone;
  });
  return [...new Set(phones)];
}
