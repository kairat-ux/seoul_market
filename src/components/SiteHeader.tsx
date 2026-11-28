import Link from "next/link";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { MenuIcon } from "./icons";
import { LocaleSwitcher, LocaleSwitcherFallback } from "./LocaleSwitcher";
import { Logo } from "./Logo";
import { LoginButton, UserNav } from "./UserNav";

interface SiteHeaderProps {
  locale: Locale;
  dict: Dictionary["nav"];
}

export function SiteHeader({ locale, dict }: SiteHeaderProps) {
  const home = `/${locale}`;
  const links = [
    { href: `${home}#how`, label: dict.how },
    { href: `${home}/brands`, label: dict.brands },
    { href: `${home}#calculator`, label: dict.calculator },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Logo href={home} />

        <nav className="hidden items-center gap-6 text-sm font-medium text-muted lg:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-ink">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Suspense fallback={<LocaleSwitcherFallback current={locale} />}>
            <LocaleSwitcher current={locale} />
          </Suspense>
          <div className="hidden sm:block">
            <Suspense fallback={<LoginButton locale={locale} label={dict.login} />}>
              <UserNav locale={locale} dict={dict} />
            </Suspense>
          </div>
          <Link href={`${home}/order`} className="btn-primary hidden !py-2.5 sm:inline-flex">
            {dict.order}
          </Link>
          <details className="group relative lg:hidden">
            <summary
              className="grid size-11 cursor-pointer list-none place-items-center rounded-full border border-line bg-surface [&::-webkit-details-marker]:hidden"
              aria-label={dict.menu}
            >
              <MenuIcon />
            </summary>
            <div className="absolute right-0 mt-2 flex w-64 flex-col gap-1 rounded-2xl border border-line bg-surface p-3 shadow-xl">
              {links.map((link) => (
                <Link key={link.href} href={link.href} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-paper">
                  {link.label}
                </Link>
              ))}
              <div className="mt-2 border-t border-line pt-2 sm:hidden">
                <Suspense fallback={<LoginButton locale={locale} label={dict.login} />}>
                  <UserNav locale={locale} dict={dict} />
                </Suspense>
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
