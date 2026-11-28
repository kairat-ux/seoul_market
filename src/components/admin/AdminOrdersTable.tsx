"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { bulkStatusAction, type AdminFormState } from "@/lib/actions/admin-actions";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order-status";
import { StatusBadge } from "../orders/StatusBadge";
import { FormMessage } from "./FormMessage";

export interface AdminOrderRow {
  id: number;
  createdAt: string;
  contactName: string;
  contactPhone: string;
  city: string;
  itemsCount: number;
  payNow: string;
  status: OrderStatus;
  needsAttention: boolean;
}

interface AdminOrdersTableProps {
  rows: readonly AdminOrderRow[];
  statusLabels: Readonly<Record<OrderStatus, string>>;
}

const INITIAL: AdminFormState = { status: "idle", message: null };

export function AdminOrdersTable({ rows, statusLabels }: AdminOrdersTableProps) {
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [state, action, isPending] = useActionState(async (previous: AdminFormState, formData: FormData) => {
    const result = await bulkStatusAction(previous, formData);
    if (result.status === "saved") setSelected(new Set());
    return result;
  }, INITIAL);
  const allSelected = rows.length > 0 && selected.size === rows.length;

  const toggle = (id: number) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  function confirmBulk(event: React.FormEvent<HTMLFormElement>) {
    const status = new FormData(event.currentTarget).get("status");
    if (status === "cancelled" && !window.confirm(`Отменить заказов: ${selected.size}? Клиенты получат SMS.`)) {
      event.preventDefault();
    }
  }

  return (
    <form action={action} onSubmit={confirmBulk}>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line text-xs text-muted uppercase">
            <tr>
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label="Выбрать все"
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map((row) => row.id)))}
                  className="size-4 accent-[var(--brand)]"
                />
              </th>
              <th className="px-4 py-3 font-medium">№</th>
              <th className="px-4 py-3 font-medium">Дата</th>
              <th className="px-4 py-3 font-medium">Клиент</th>
              <th className="px-4 py-3 font-medium">Город</th>
              <th className="px-4 py-3 text-right font-medium">Товаров</th>
              <th className="px-4 py-3 text-right font-medium">К оплате</th>
              <th className="px-4 py-3 font-medium">Статус</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.id} className={row.needsAttention ? "bg-warn-soft/50" : "hover:bg-paper"}>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    name="orderId"
                    value={row.id}
                    aria-label={`Выбрать заказ ${row.id}`}
                    checked={selected.has(row.id)}
                    onChange={() => toggle(row.id)}
                    className="size-4 accent-[var(--brand)]"
                  />
                </td>
                <td className="px-4 py-3 font-semibold">
                  <Link href={`/admin/orders/${row.id}`} className="text-brand hover:underline">#{row.id}</Link>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-muted">{row.createdAt}</td>
                <td className="px-4 py-3">
                  <p>{row.contactName}</p>
                  <p className="text-xs text-muted">{row.contactPhone}</p>
                </td>
                <td className="px-4 py-3">{row.city}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.itemsCount}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.payNow}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={row.status} label={statusLabels[row.status]} />
                    {row.needsAttention && <span className="text-xs font-semibold text-warn">ждёт дольше нормы</span>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected.size > 0 && (
        <div className="sticky bottom-4 mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-ink p-3 text-sm text-white shadow-xl">
          <span className="px-2">Выбрано: {selected.size}</span>
          <label htmlFor="bulk-status" className="sr-only">Новый статус</label>
          <select id="bulk-status" name="status" defaultValue="shipped" className="rounded-xl bg-white px-3 py-2 text-ink">
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>{statusLabels[status]}</option>
            ))}
          </select>
          <button type="submit" disabled={isPending} className="btn bg-white !py-2 text-ink hover:bg-white/90">
            {isPending ? "Обновляем…" : "Сменить статус"}
          </button>
          <button type="button" onClick={() => setSelected(new Set())} className="px-2 text-white/70 hover:text-white">
            Снять выбор
          </button>
        </div>
      )}
      <div className="mt-4">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
