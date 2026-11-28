"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { STORE_CATEGORIES, STORES, type StoreCategory } from "@/lib/stores";
import { StoresGrid } from "./StoresGrid";

interface StoresBrowserProps {
  locale: Locale;
  dict: Dictionary;
}

export function StoresBrowser({ locale, dict }: StoresBrowserProps) {
  const [category, setCategory] = useState<StoreCategory | null>(null);
  const visible = category ? STORES.filter((store) => store.category === category) : STORES;
  const options: ReadonlyArray<{ value: StoreCategory | null; label: string }> = [
    { value: null, label: dict.brandsPage.all },
    ...STORE_CATEGORIES.map((value) => ({ value, label: dict.categoryNames[value] })),
  ];

  return (
    <>
      <div className="mb-8 flex flex-wrap gap-2" role="group">
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            onClick={() => setCategory(option.value)}
            aria-pressed={category === option.value}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              category === option.value ? "border-ink bg-ink text-white" : "border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      <StoresGrid locale={locale} stores={visible} dict={dict} />
    </>
  );
}
