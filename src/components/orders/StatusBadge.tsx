import type { OrderStatus } from "@/lib/order-status";

const STATUS_STYLES: Readonly<Record<OrderStatus, string>> = {
  new: "bg-warn-soft text-warn",
  awaiting_payment: "bg-accent-soft text-accent",
  paid: "bg-brand-soft text-brand",
  purchased: "bg-brand-soft text-brand",
  at_warehouse: "bg-brand-soft text-brand",
  shipped: "bg-brand-soft text-brand",
  arrived: "bg-ok-soft text-ok",
  delivered: "bg-ok-soft text-ok",
  cancelled: "bg-paper text-muted",
};

interface StatusBadgeProps {
  status: OrderStatus;
  label: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${STATUS_STYLES[status]}`}>
      {label}
    </span>
  );
}
