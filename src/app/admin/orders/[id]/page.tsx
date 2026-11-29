import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminOrderForm } from "@/components/admin/AdminOrderForm";
import { OrderItemsList, OrderNotes, OrderTotals } from "@/components/orders/OrderDetails";
import { StatusBadge } from "@/components/orders/StatusBadge";
import { getDictionary } from "@/i18n/dictionaries";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, formatKrw, whatsappLinkTo } from "@/lib/format";
import { ORDER_STATUSES } from "@/lib/order-status";
import { getOrderById } from "@/lib/orders-repo";
import { getTariffs } from "@/lib/settings-repo";

const dict = getDictionary("ru");
const statusLabels = Object.fromEntries(ORDER_STATUSES.map((status) => [status, dict.statuses[status].label])) as Record<
  (typeof ORDER_STATUSES)[number],
  string
>;

const SMS_LABEL = { sent: "SMS ушло", failed: "SMS не ушло", skipped: "без SMS" } as const;
const SMS_BADGE = { sent: "bg-ok-soft text-ok", failed: "bg-accent-soft text-accent", skipped: "bg-paper text-muted" } as const;

/** Admin pages read the session and live data on every request. */
export const instant = false;

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();

  const [order, tariffs] = await Promise.all([getOrderById(orderId), getTariffs()]);
  if (!order) notFound();

  return (
    <>
      <Link href="/admin" className="text-sm text-muted hover:text-ink">← Все заказы</Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Заказ #{order.id}</h1>
          <p className="text-sm text-muted">
            Создан {formatDateTime(order.createdAt)} · обновлён {formatDateTime(order.updatedAt)}
          </p>
        </div>
        <StatusBadge status={order.status} label={statusLabels[order.status]} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Клиент</h2>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Имя</dt><dd>{order.contactName || "Аккаунт удалён клиентом"}</dd></div>
              <div>
                <dt className="text-muted">Телефон</dt>
                <dd>
                  {order.contactPhone ? (
                    <a href={whatsappLinkTo(order.contactPhone)} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">
                      {order.contactPhone}
                    </a>
                  ) : "—"}
                </dd>
              </div>
              <div><dt className="text-muted">Город</dt><dd>{order.city}</dd></div>
              {order.address && <div><dt className="text-muted">Адрес</dt><dd>{order.address}</dd></div>}
              <div><dt className="text-muted">Сумма в магазине</dt><dd>{formatKrw(order.itemsTotalKrw)} (курс {order.krwToKzt})</dd></div>
            </dl>
            {order.comment && <p className="mt-4 rounded-xl bg-paper p-3 text-sm">{order.comment}</p>}
          </section>
          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Товары</h2>
            <OrderItemsList order={order} dict={dict} />
          </section>
          <OrderNotes order={order} dict={dict} />
        </div>

        <div className="space-y-6">
          <AdminOrderForm
            key={order.updatedAt.toISOString()}
            orderId={order.id}
            statusLabels={statusLabels}
            tariffs={tariffs}
            order={{ payNowKzt: order.payNowKzt, contactPhone: order.contactPhone }}
            initial={{
              status: order.status,
              weightKg: order.weightKg ?? "",
              shippingKzt: order.shippingKzt === null ? "" : String(order.shippingKzt),
              adminNote: order.adminNote ?? "",
              paymentUrl: order.paymentUrl ?? "",
            }}
          />
          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Расчёт</h2>
            <OrderTotals order={order} dict={dict} />
          </section>
          <section className="card p-5">
            <h2 className="mb-4 font-semibold">История и SMS</h2>
            <ol className="space-y-3 text-sm">
              {order.events.map((event) => (
                <li key={event.id} className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{statusLabels[event.status]}</p>
                    {event.note && <p className="text-muted">{event.note}</p>}
                    <p className="text-xs text-muted">{formatDateTime(event.createdAt)}</p>
                  </div>
                  {event.smsStatus && (
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${SMS_BADGE[event.smsStatus]}`}>
                      {SMS_LABEL[event.smsStatus]}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </>
  );
}
