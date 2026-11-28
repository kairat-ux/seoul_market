import type { Locale } from "@/i18n/config";

/**
 * Real business details. Empty fields are hidden on the site, so nothing fake is ever shown.
 * Fill these in before launch.
 */
export interface CompanyInfo {
  /** e.g. "ТОО «Seoul Market»" or "ИП Иванов И. И." */
  legalName: string;
  /** 12-digit БИН / ИИН */
  bin: string;
  pickupAddress: Readonly<Record<Locale, string>>;
  /** Support and pickup hours, e.g. "Пн–Сб, 10:00–20:00" */
  hours: Readonly<Record<Locale, string>>;
  /** Promise shown after ordering: the manager replies within this many minutes during working hours. */
  replyWithinMinutes: number;
  instagramUrl: string;
  telegramUrl: string;
  email: string;
}

export const COMPANY: CompanyInfo = {
  legalName: "",
  bin: "",
  pickupAddress: { ru: "", kz: "" },
  hours: { ru: "Пн–Сб, 10:00–20:00", kz: "Дс–Сн, 10:00–20:00" },
  replyWithinMinutes: 30,
  instagramUrl: "",
  telegramUrl: "",
  email: "",
};
