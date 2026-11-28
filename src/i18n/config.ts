/** URL segments. "kz" is what Kazakh users expect in a URL; the HTML lang code is "kk". */
export const LOCALES = ["ru", "kz"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ru";

export const HTML_LANG: Readonly<Record<Locale, string>> = { ru: "ru", kz: "kk" };
export const LOCALE_LABEL: Readonly<Record<Locale, string>> = { ru: "RU", kz: "KZ" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Replaces {name} placeholders: format("от {min} ₸", { min: "5 000" }). */
export function format(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
