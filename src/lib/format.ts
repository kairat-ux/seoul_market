const numberFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const weightFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const usdFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Almaty",
});
const dateTimeFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Almaty",
});

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function formatKzt(value: number): string {
  return `${numberFormat.format(value)} ₸`;
}

export function formatKrw(value: number): string {
  return `${numberFormat.format(value)} ₩`;
}

/** Dollars as shops print them ($27.29), so the customer recognises the price from the page. */
export function formatUsd(value: number): string {
  return usdFormat.format(value);
}

export function formatWeight(value: number): string {
  return weightFormat.format(value);
}

export function formatDate(value: Date): string {
  return dateFormat.format(value);
}

export function formatDateTime(value: Date): string {
  return dateTimeFormat.format(value);
}

/** "+77011234567" → "+7 701 123 45 67"; anything else is returned unchanged. */
export function formatPhone(phone: string): string {
  const match = /^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/.exec(phone);
  return match ? `+7 ${match[1]} ${match[2]} ${match[3]} ${match[4]}` : phone;
}

/** wa.me link to any phone number (non-digits are stripped). */
export function whatsappLinkTo(phone: string, text?: string): string {
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${phone.replace(/\D/g, "")}${query}`;
}

/** wa.me link to the shop's support number from NEXT_PUBLIC_WHATSAPP_PHONE. */
export function whatsappLink(text?: string): string {
  return whatsappLinkTo(process.env.NEXT_PUBLIC_WHATSAPP_PHONE ?? "", text);
}
