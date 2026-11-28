"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LOCALE_LABEL, LOCALES, type Locale } from "@/i18n/config";

interface LocaleSwitcherProps {
  current: Locale;
}

function swapLocale(pathname: string, locale: Locale): string {
  const [, , ...rest] = pathname.split("/");
  return `/${[locale, ...rest].join("/")}`.replace(/\/$/, "");
}

export function LocaleSwitcher({ current }: LocaleSwitcherProps) {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  return (
    <div className="flex rounded-full border border-line bg-surface p-0.5 text-xs font-semibold">
      {LOCALES.map((locale) => (
        <Link
          key={locale}
          href={`${swapLocale(pathname, locale)}${search ? `?${search}` : ""}`}
          aria-current={locale === current ? "true" : undefined}
          className={`grid min-h-9 min-w-10 place-items-center rounded-full px-2.5 transition-colors ${
            locale === current ? "bg-ink text-white" : "text-muted hover:text-ink"
          }`}
        >
          {LOCALE_LABEL[locale]}
        </Link>
      ))}
    </div>
  );
}

export function LocaleSwitcherFallback({ current }: LocaleSwitcherProps) {
  return (
    <div className="flex rounded-full border border-line bg-surface p-0.5 text-xs font-semibold">
      {LOCALES.map((locale) => (
        <span
          key={locale}
          className={`grid min-h-9 min-w-10 place-items-center rounded-full px-2.5 ${locale === current ? "bg-ink text-white" : "text-muted"}`}
        >
          {LOCALE_LABEL[locale]}
        </span>
      ))}
    </div>
  );
}
