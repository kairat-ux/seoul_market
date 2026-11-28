import type { Locale } from "./config";
import { kz } from "./kz";
import { ru, type Dictionary } from "./ru";

const dictionaries: Readonly<Record<Locale, Dictionary>> = { ru, kz };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export type { Dictionary };
