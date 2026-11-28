import type { Dictionary } from "@/i18n/dictionaries";
import { format } from "@/i18n/config";
import type { OrderWithDetails } from "@/lib/orders-repo";
import { ACTIVE_FLOW, statusStep } from "@/lib/order-status";
import { formatDateTime, formatKrw, formatKzt, formatWeight } from "@/lib/format";
import { BoxIcon, CheckIcon, ExternalIcon } from "../icons";

interface OrderPartProps {
  order: OrderWithDetails;
  dict: Dictionary;
}

/** Progress through the normal flow, with the date each reached step happened. */
export function OrderProgress({ order, dict }: OrderPartProps) {
  if (order.status === "cancelled") {
    return <p className="rounded-2xl bg-paper p-4 text-sm text-muted">{dict.statuses.cancelled.text}</p>;
  }
  const current = statusStep(order.status);
  const reachedAt = new Map(order.events.map((event) => [event.status, event.createdAt]));

  return (
    <ol className="space-y-0">
      {ACTIVE_FLOW.map((status, index) => {
        const isDone = index <= current;
        const date = reachedAt.get(status);
        return (
          <li key={status} className="relative flex gap-4 pb-5 last:pb-0">
            {index < ACTIVE_FLOW.length - 1 && (
              <span className={`absolute top-7 left-[13px] h-[calc(100%-1.5rem)] w-0.5 ${index < current ? "bg-brand" : "bg-line"}`} />
            )}
            <span
              className={`relative grid size-7 shrink-0 place-items-center rounded-full border-2 ${
                isDone ? "border-brand bg-brand text-white" : "border-line bg-surface"
              }`}
            >
              {isDone && <CheckIcon width={14} height={14} />}
            </span>
            <div className={isDone ? "" : "text-muted"}>
              <p className={`text-sm ${index === current ? "font-semibold" : ""}`}>{dict.statuses[status].label}</p>
              {index === current && <p className="text-xs text-muted">{dict.statuses[status].text}</p>}
              {isDone && date && <p className="text-xs text-muted">{formatDateTime(date)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderNotes({ order, dict }: OrderPartProps) {
  const notes = order.events.filter((event) => event.note);
  if (notes.length === 0) return null;
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">{dict.account.managerNote}</p>
      {notes.map((event) => (
        <div key={event.id} className="rounded-2xl bg-brand-soft p-4 text-sm">
          <p>{event.note}</p>
          <p className="mt-1 hint">{formatDateTime(event.createdAt)}</p>
        </div>
      ))}
    </div>
  );
}

export function OrderItemsList({ order, dict }: OrderPartProps) {
  return (
    <ul className="divide-y divide-line">
      {order.items.map((item) => (
        <li key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
          <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-paper text-muted">
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.imageUrl} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <BoxIcon />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{item.title}</p>
            {item.options && <p className="text-sm text-muted">{item.options}</p>}
            <p className="mt-1 text-sm text-muted tabular-nums">
              {item.quantity} × {formatKrw(item.priceKrw)}
            </p>
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-brand hover:underline">
              {dict.account.openInStore}
              <ExternalIcon width={12} height={12} />
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function OrderTotals({ order, dict }: OrderPartProps) {
  const weight = order.weightKg === null ? null : Number(order.weightKg);
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between gap-3">
        <dt className="text-muted">{dict.checkout.goods}</dt>
        <dd className="tabular-nums">{formatKzt(order.goodsKzt)}</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-muted">{dict.checkout.fee}</dt>
        <dd className="tabular-nums">{formatKzt(order.serviceFeeKzt)}</dd>
      </div>
      <div className="flex justify-between gap-3 border-t border-line pt-2 font-semibold">
        <dt>{dict.account.payNow}</dt>
        <dd className="tabular-nums">{formatKzt(order.payNowKzt)}</dd>
      </div>
      <div className="flex justify-between gap-3 pt-2">
        <dt className="text-muted">{dict.account.shipping}</dt>
        <dd className="text-right tabular-nums">
          {order.shippingKzt === null ? dict.account.shippingPending : formatKzt(order.shippingKzt)}
        </dd>
      </div>
      {weight !== null && (
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{dict.account.weight}</dt>
          <dd className="tabular-nums">{formatWeight(weight)} {dict.common.kg}</dd>
        </div>
      )}
      <p className="pt-2 text-xs text-muted">{format(dict.account.itemsCount, { count: order.items.length })}</p>
    </dl>
  );
}
