import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { onest, unbounded } from "../fonts";
import "../globals.css";

/** Admin pages always read the session and fresh data; blocking navigation is fine here. */
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Админка · Seoul Market", template: "%s · Админка" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="ru" className={`${onest.variable} ${unbounded.variable} antialiased`}>
      <body className="min-h-dvh">
        <header className="border-b border-line bg-ink text-white">
          <div className="container-page flex h-14 items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-6">
              <Link href="/admin" className="font-display font-semibold">Seoul Market · Админка</Link>
              <Link href="/admin" className="text-white/70 hover:text-white">Заказы</Link>
              <Link href="/admin/settings" className="text-white/70 hover:text-white">Тарифы</Link>
            </div>
            <Link href="/ru" className="text-white/70 hover:text-white">На сайт →</Link>
          </div>
        </header>
        <main className="container-page py-8">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" />}>{children}</Suspense>
        </main>
      </body>
    </html>
  );
}
