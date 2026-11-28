import type { Locale } from "@/i18n/config";

/** Largest cities first. Almaty is the pickup point; others go by courier. */
export const CITIES: ReadonlyArray<Readonly<Record<Locale, string>>> = [
  { ru: "Алматы", kz: "Алматы" },
  { ru: "Астана", kz: "Астана" },
  { ru: "Шымкент", kz: "Шымкент" },
  { ru: "Караганда", kz: "Қарағанды" },
  { ru: "Актобе", kz: "Ақтөбе" },
  { ru: "Тараз", kz: "Тараз" },
  { ru: "Павлодар", kz: "Павлодар" },
  { ru: "Усть-Каменогорск", kz: "Өскемен" },
  { ru: "Семей", kz: "Семей" },
  { ru: "Атырау", kz: "Атырау" },
  { ru: "Костанай", kz: "Қостанай" },
  { ru: "Кызылорда", kz: "Қызылорда" },
  { ru: "Уральск", kz: "Орал" },
  { ru: "Петропавловск", kz: "Петропавл" },
  { ru: "Актау", kz: "Ақтау" },
  { ru: "Талдыкорган", kz: "Талдықорған" },
  { ru: "Туркестан", kz: "Түркістан" },
  { ru: "Кокшетау", kz: "Көкшетау" },
];

export const PICKUP_CITY = CITIES[0];

export function cityNames(locale: Locale): string[] {
  return CITIES.map((city) => city[locale]);
}

export function isPickupCity(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  return normalized === PICKUP_CITY.ru.toLowerCase() || normalized === PICKUP_CITY.kz.toLowerCase();
}
