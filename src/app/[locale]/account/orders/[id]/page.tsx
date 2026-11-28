import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderItemsList, OrderNotes, OrderProgress, OrderTotals } from "@/components/orders/OrderDetails";
import { ClearCheckoutDraft } from "@/components/checkout/ClearCheckoutDraft";
import { OrderNextStep } from "@/components/orders/OrderNextStep";
import { COMPANY } from "@/content/company";
import { StatusBadge } from "@/components/orders/StatusBadge";
import { format, isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { getOrderForUser } from "@/lib/orders-repo";

type OrderPageProps = PageProps<"/[locale]/account/orders/[id]">;

async function OrderView({ params, searchParams }: OrderPageProps) {
  const [{ locale: rawLocale, id }, { created }] = await Promise.all([params, searchParams]);
  if (!isLocale(rawLocale)) notFound();
  const locale: Locale = rawLocale;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();

  const dict = getDictionary(locale);
  const user = await requireUser(locale, `/${locale}/account/orders/${orderId}`);
  const order = await getOrderForUser(orderId, user.id);
  if (!order) notFound();

  return (
    <>
      <Link href={`/${locale}/account`} className="mb-6 inline-block text-sm text-muted hover:text-ink">← {dict.account.back}</Link>
      {created === "1" && <ClearCheckoutDraft />}
      {created === "1" && (
        <p role="status" className="mb-6 rounded-2xl bg-ok-soft p-4 text-sm font-medium text-ok">{format(dict.account.created_toast, { minutes: COMPANY.replyWithinMinutes })}</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">{format(dict.account.order, { id: order.id })}</h1>
          <p className="mt-1 text-sm text-muted">{format(dict.account.created, { date: formatDateTime(order.createdAt) })}</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={order.status} label={dict.statuses[order.status].label} />
          <Link href={`/${locale}/order?repeat=${order.id}`} className="btn-secondary !py-2">
            {dict.account.repeat}
          </Link>
        </div>
      </div>

      <div className="mt-6">
        <OrderNextStep order={order} dict={dict} locale={locale} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 font-semibold">{dict.account.items}</h2>
            <OrderItemsList order={order} dict={dict} />
          </section>
          <OrderNotes order={order} dict={dict} />
        </div>
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 font-semibold">{dict.account.total}</h2>
            <OrderTotals order={order} dict={dict} />
          </section>
          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 font-semibold">{dict.account.timeline}</h2>
            <OrderProgress order={order} dict={dict} />
          </section>
        </div>
      </div>
    </>
  );
}

/** Everything depends on the order id, which is only known at request time, so it all streams. */
export default function OrderPage({ params, searchParams }: OrderPageProps) {
  return (
    <div className="container-page max-w-5xl py-12">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" />}>
        <OrderView params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
