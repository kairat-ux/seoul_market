import Link from "next/link";
import { AdminOrdersTable, type AdminOrderRow } from "@/components/admin/AdminOrdersTable";
import { getDictionary } from "@/i18n/dictionaries";
import { needsAttention } from "@/lib/admin-attention";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, formatKzt, formatPhone } from "@/lib/format";
import { isOrderStatus, ORDER_STATUSES, type OrderStatus } from "@/lib/order-status";
import { countOrdersByStatus, listOrdersForAdmin, type OrderWithDetails } from "@/lib/orders-repo";

const DELETED_CUSTOMER = "Аккаунт удалён";

const { statuses } = getDictionary("ru");
const statusLabels = Object.fromEntries(ORDER_STATUSES.map((status) => [status, statuses[status].label])) as Record<
  OrderStatus,
  string
>;
const MAX_QUERY_LENGTH = 80;

/** Admin pages read the session and live data on every request. */
export const instant = false;

function filterHref(status: OrderStatus | undefined, query: string): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (query) params.set("q", query);
  const search = params.toString();
  return search ? `/admin?${search}` : "/admin";
}

/** Plain, serializable rows for the client table; "needs attention" is judged against the current time. */
function toRows(orders: readonly OrderWithDetails[]): AdminOrderRow[] {
  const now = Date.now();
  return orders.map((order) => ({
    id: order.id,
    createdAt: formatDateTime(order.createdAt),
    contactName: order.contactName || DELETED_CUSTOMER,
    contactPhone: formatPhone(order.contactPhone),
    city: order.address ? `${order.city}, ${order.address}` : order.city,
    itemsCount: order.items.length,
    payNow: formatKzt(order.payNowKzt),
    status: order.status,
    needsAttention: needsAttention(order, now),
  }));
}

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const { status, q } = await searchParams;
  const filter = isOrderStatus(status) ? status : undefined;
  const query = typeof q === "string" ? q.trim().slice(0, MAX_QUERY_LENGTH) : "";
  const [orders, counts] = await Promise.all([listOrdersForAdmin({ status: filter, query }), countOrdersByStatus()]);
  const total = Object.values(counts).reduce((sum, value) => sum + (value ?? 0), 0);
  const rows = toRows(orders);
  const attentionCount = rows.filter((row) => row.needsAttention).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Заказы</h1>
        <form action="/admin" className="flex w-full gap-2 sm:w-auto">
          {filter && <input type="hidden" name="status" value={filter} />}
          <label htmlFor="admin-search" className="sr-only">Поиск</label>
          <input
            id="admin-search"
            name="q"
            defaultValue={query}
            placeholder="№ заказа, телефон или имя"
            className="field !py-2.5 sm:w-72"
          />
          <button type="submit" className="btn-secondary !py-2.5">Найти</button>
        </form>
      </div>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Фильтр по статусу">
        {[undefined, ...ORDER_STATUSES].map((value) => {
          const count = value ? (counts[value] ?? 0) : total;
          return (
            <Link
              key={value ?? "all"}
              href={filterHref(value, query)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${
                value === filter ? "border-ink bg-ink text-white" : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              {value ? statusLabels[value] : "Все"}
              <span className="tabular-nums opacity-70">{count}</span>
            </Link>
          );
        })}
      </nav>

      {attentionCount > 0 && (
        <p className="mt-4 rounded-2xl bg-warn-soft px-4 py-3 text-sm text-warn">
          Ждут дольше нормы: {attentionCount}. Новые заказы без ответа больше 2 часов и оплаченные, но не выкупленные больше 2 суток.
        </p>
      )}

      <div className="mt-6">
        {rows.length === 0 ? (
          <p className="card p-10 text-center text-muted">{query ? "Ничего не нашлось" : "Заказов нет"}</p>
        ) : (
          <AdminOrdersTable rows={rows} statusLabels={statusLabels} />
        )}
      </div>
    </>
  );
}
