import { z } from "zod";
import { ITEM_KINDS } from "@/lib/parcel";
import type { ContactDraft, DraftItem } from "./types";

const DRAFT_VERSION = 1;
export const DRAFT_STORAGE_KEY = "sm_checkout_draft";
const MAX_FIELD = 2000;

export interface CheckoutDraft {
  items: DraftItem[];
  contact: ContactDraft;
}

const text = z.string().max(MAX_FIELD);
const httpUrl = text.refine((value) => /^https?:\/\//i.test(value), "invalid_url");

/** Browser storage is untrusted: validate everything before putting it back into the form. */
const draftSchema = z.object({
  version: z.literal(DRAFT_VERSION),
  items: z
    .array(
      z.object({
        key: text,
        url: httpUrl,
        title: text,
        imageUrl: httpUrl.nullable(),
        size: text,
        color: text,
        note: text,
        kind: z.enum(ITEM_KINDS),
        quantity: text,
        priceKrw: text,
        needsManual: z.boolean().optional(),
      }),
    )
    .max(30),
  contact: z.object({ name: text, phone: text, city: text, address: text.default(""), comment: text }),
});

export function serializeDraft(draft: CheckoutDraft): string {
  return JSON.stringify({ version: DRAFT_VERSION, ...draft });
}

export function parseDraft(raw: string | null): CheckoutDraft | null {
  if (!raw) return null;
  try {
    const parsed = draftSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    const { items, contact } = parsed.data;
    return { items, contact };
  } catch {
    return null; // corrupted JSON: start with an empty form
  }
}

/** localStorage can throw (private mode, blocked storage); a draft is a convenience, so fail quietly. */
export function loadDraft(): CheckoutDraft | null {
  try {
    return parseDraft(window.localStorage.getItem(DRAFT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveDraft(draft: CheckoutDraft): void {
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, serializeDraft(draft));
  } catch {
    // Storage unavailable; the form still works, it just won't survive a reload.
  }
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}
