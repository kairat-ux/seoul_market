import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusBadge } from "@/components/orders/StatusBadge";
import { format, isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth";
import { formatDate, formatKzt, formatPhone } from "@/lib/format";
import { initials } from "@/lib/initials";
import { listOrdersForUser } from "@/lib/orders-repo";

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).account.title, robots: { index: false } } : {};
}

async function OrdersList({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const user = await requireUser(locale, `/${locale}/account`);
  const orders = await listOrdersForUser(user.id);

  return (
    <>
      <p className="mt-2 text-muted">{format(dict.account.hello, { name: user.name || formatPhone(user.phone) })}</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          {orders.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-muted">{dict.account.empty}</p>
              <Link href={`/${locale}/order`} className="btn-primary mt-6">
                {dict.account.emptyCta}
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {orders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/${locale}/account/orders/${order.id}`}
                    className="card flex flex-col gap-3 p-5 transition-colors hover:border-ink sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-semibold">{format(dict.account.order, { id: order.id })}</p>
                      <p className="text-sm text-muted">
                        {format(dict.account.created, { date: formatDate(order.createdAt) })} ·{" "}
                        {format(dict.account.itemsCount, { count: order.items.length })}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-semibold tabular-nums">{formatKzt(order.payNowKzt)}</span>
                      <StatusBadge status={order.status} label={dict.statuses[order.status].label} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Link href={`/${locale}/account/profile`} className="card flex items-center gap-3 self-start p-5 transition-colors hover:border-ink">
          <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-brand">
            {initials(user.name, user.phone)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{dict.account.profileLink}</span>
            <span className="block text-sm text-muted">{dict.account.profileLinkText}</span>
          </span>
          <span aria-hidden="true">›</span>
        </Link>
      </div>
    </>
  );
}

export default async function AccountPage({ params }: PageProps<"/[locale]/account">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="container-page max-w-5xl py-12">
      <div className="flex items-start justify-between gap-4">
        <h1 className="page-title">{dict.account.title}</h1>
        <Link href={`/${locale}/order`} className="btn-primary">
          {dict.account.newOrder}
        </Link>
      </div>
      <Suspense fallback={<div className="mt-8 h-40 animate-pulse rounded-3xl bg-surface" />}>
        <OrdersList locale={locale} />
      </Suspense>
    </div>
  );
}
