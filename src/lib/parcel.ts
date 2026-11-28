/** What kind of thing an item is; used only to estimate parcel weight before weighing. */
export const ITEM_KINDS = ["cosmetics", "clothes", "outerwear", "shoes", "electronics", "other"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

/** Typical shipped weight with packaging, in kg. Rough on purpose: the real weight is measured in Seoul. */
export const KIND_WEIGHT_KG: Readonly<Record<ItemKind, number>> = {
  cosmetics: 0.3,
  clothes: 0.5,
  outerwear: 1.2,
  shoes: 1.5,
  electronics: 1.5,
  other: 0.5,
};

export function isItemKind(value: unknown): value is ItemKind {
  return typeof value === "string" && (ITEM_KINDS as readonly string[]).includes(value);
}

interface KindQuantity {
  kind: ItemKind;
  quantity: number;
}

const TENTHS = 10;

export function estimateParcelKg(items: readonly KindQuantity[]): number {
  const total = items.reduce((sum, item) => {
    const quantity = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 0;
    return sum + KIND_WEIGHT_KG[item.kind] * quantity;
  }, 0);
  return Math.round(total * TENTHS) / TENTHS;
}

export interface OptionFields {
  size: string;
  color: string;
  note: string;
}

const SIZE_LABEL = "Размер: ";
const COLOR_LABEL = "Цвет: ";
const SEPARATOR = "; ";

/** Stored as one text column; labels are Russian because the manager reads it in the admin panel. */
export function composeOptions({ size, color, note }: OptionFields): string {
  return [
    size.trim() && `${SIZE_LABEL}${size.trim()}`,
    color.trim() && `${COLOR_LABEL}${color.trim()}`,
    note.trim(),
  ]
    .filter(Boolean)
    .join(SEPARATOR);
}

export function splitOptions(value: string | null): OptionFields {
  const fields: OptionFields = { size: "", color: "", note: "" };
  if (!value) return fields;
  const notes: string[] = [];
  for (const part of value.split(SEPARATOR)) {
    if (part.startsWith(SIZE_LABEL)) fields.size = part.slice(SIZE_LABEL.length);
    else if (part.startsWith(COLOR_LABEL)) fields.color = part.slice(COLOR_LABEL.length);
    else notes.push(part);
  }
  return { ...fields, note: notes.join(SEPARATOR) };
}
