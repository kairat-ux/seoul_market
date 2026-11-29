import { isPickupCity } from "@/lib/cities";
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
  /** Street, house, flat; only used for courier cities. */
  address: string;
  comment: string;
}

/** What the account brings to checkout: name, phone and the saved default address. */
export type ContactDefaults = Omit<ContactDraft, "comment">;

/**
 * Combines a restored draft with account details. Name and phone come from the account when it has
 * them. City and address move as a pair: an address typed in the draft wins, otherwise the saved
 * default address fills both, otherwise the draft city stays.
 */
export function mergeRestoredContact(defaults: ContactDefaults, draft: ContactDraft): ContactDraft {
  const place = draft.address
    ? { city: draft.city, address: draft.address }
    : defaults.address
      ? { city: defaults.city, address: defaults.address }
      : { city: draft.city || defaults.city, address: "" };
  return {
    name: defaults.name || draft.name,
    phone: defaults.phone || draft.phone,
    ...place,
    comment: draft.comment,
  };
}

/** Shapes form state into what the server's orderInputSchema expects. */
export function buildOrderPayload(contact: ContactDraft, items: readonly DraftItem[]) {
  return {
    contactName: contact.name,
    contactPhone: contact.phone,
    city: contact.city,
    address: isPickupCity(contact.city) ? "" : contact.address,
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
