import { composeOptions, type ItemKind } from "@/lib/parcel";

/** An item as edited in the checkout form; numbers stay strings until submit. */
export interface DraftItem {
  key: string;
  url: string;
  title: string;
  imageUrl: string | null;
  size: string;
  color: string;
  note: string;
  /** Only used to estimate the parcel weight; not stored on the order. */
  kind: ItemKind;
  quantity: string;
  priceKrw: string;
  /** The shop page could not be read fully; the customer fills title/price by hand. */
  needsManual?: boolean;
}

export function parseWholeNumber(value: string): number {
  const digits = value.replace(/[\s,]/g, "");
  return /^\d+$/.test(digits) ? Number(digits) : NaN;
}

/** Something was typed, but it isn't a positive whole number (e.g. a dollar price "623.46"). */
export function isInvalidWholeNumber(value: string): boolean {
  return value.trim() !== "" && !(parseWholeNumber(value) > 0);
}

export interface ContactDraft {
  name: string;
  phone: string;
  city: string;
  comment: string;
}

/** Shapes form state into what the server's orderInputSchema expects. */
export function buildOrderPayload(contact: ContactDraft, items: readonly DraftItem[]) {
  return {
    contactName: contact.name,
    contactPhone: contact.phone,
    city: contact.city,
    comment: contact.comment,
    items: toOrderItems(items),
  };
}

export function toOrderItems(items: readonly DraftItem[]) {
  return items.map((item) => ({
    url: item.url,
    title: item.title,
    imageUrl: item.imageUrl ?? "",
    options: composeOptions(item),
    quantity: parseWholeNumber(item.quantity),
    priceKrw: parseWholeNumber(item.priceKrw),
  }));
}
