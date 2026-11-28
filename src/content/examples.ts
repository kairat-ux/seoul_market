import type { Locale } from "@/i18n/config";
import type { ItemKind } from "@/lib/parcel";

/**
 * Example shown on the landing page. Prices are recalculated from the live tariffs.
 * kzRetailKzt: what the same item costs in Kazakhstan. Leave null unless you have a real, current
 * price to back it up; the comparison line is hidden when it is null.
 */
export interface ExampleOrder {
  title: Readonly<Record<Locale, string>>;
  priceKrw: number;
  kind: ItemKind;
  kzRetailKzt: number | null;
}

export const HERO_EXAMPLE: ExampleOrder = {
  title: { ru: "Кроссовки New Balance 530", kz: "New Balance 530 кроссовкасы" },
  priceKrw: 139_000,
  kind: "shoes",
  kzRetailKzt: null,
};
