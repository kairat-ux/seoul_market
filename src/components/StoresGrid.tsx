import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Store } from "@/lib/stores";

interface StoresGridProps {
  locale: Locale;
  stores: readonly Store[];
  dict: Dictionary;
}

function monogram(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

/** Each store leads to its own page with ordering tips and a link to the shop. */
export function StoresGrid({ locale, stores, dict }: StoresGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      {stores.map((store) => (
        <li key={store.slug}>
          <Link
            href={`/${locale}/stores/${store.slug}`}
            className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-ink sm:p-4"
          >
            {store.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={store.logo} alt="" className="size-11 shrink-0 rounded-xl object-contain" />
            ) : (
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink text-[13px] font-bold text-white sm:size-11">
                {monogram(store.name)}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{store.name}</span>
              <span className="block truncate text-[13px] text-muted">
                {dict.categoryNames[store.category]}
                {store.autofill === "full" && <span className="text-ok"> · {dict.storePage.autofillShort}</span>}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
