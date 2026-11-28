"use client";

import { useActionState, useState, type FormEvent } from "react";
import { buildNoteTemplates } from "@/lib/admin-attention";
import { updateOrderAction, type AdminFormState } from "@/lib/actions/admin-actions";
import { formatKzt } from "@/lib/format";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order-status";
import { estimateShippingKzt, type Tariffs } from "@/lib/pricing";
import { FormMessage } from "./FormMessage";

interface AdminOrderFormProps {
  orderId: number;
  statusLabels: Readonly<Record<OrderStatus, string>>;
  tariffs: Tariffs;
  /** Used to fill message templates. */
  order: { payNowKzt: number; contactPhone: string };
  initial: {
    status: OrderStatus;
    weightKg: string;
    shippingKzt: string;
    adminNote: string;
    paymentUrl: string;
  };
}

const INITIAL_STATE: AdminFormState = { status: "idle", message: null };

export function AdminOrderForm({ orderId, statusLabels, tariffs, order, initial }: AdminOrderFormProps) {
  const [state, formAction, isPending] = useActionState(updateOrderAction.bind(null, orderId), INITIAL_STATE);
  const [status, setStatus] = useState<OrderStatus>(initial.status);
  const [weight, setWeight] = useState(initial.weightKg);
  const [shipping, setShipping] = useState(initial.shippingKzt);
  const [note, setNote] = useState("");
  const weightKg = Number(weight.replace(",", ".")) || null;
  const suggested = estimateShippingKzt(weightKg, tariffs);
  const shippingKzt = /^\d+$/.test(shipping) ? Number(shipping) : null;
  const templates = buildNoteTemplates({
    payNowKzt: order.payNowKzt,
    contactPhone: order.contactPhone,
    weightKg: weightKg === null ? null : String(weightKg),
    shippingKzt,
  });

  function confirmCancel(event: FormEvent<HTMLFormElement>) {
    if (status === "cancelled" && initial.status !== "cancelled" && !window.confirm("Отменить заказ? Клиент получит SMS.")) {
      event.preventDefault();
    }
  }

  return (
    <form action={formAction} onSubmit={confirmCancel} className="card space-y-4 p-5">
      <h2 className="font-semibold">Управление заказом</h2>

      <div>
        <label htmlFor="status" className="field-label">Статус</label>
        <select
          id="status"
          name="status"
          value={status}
          onChange={(event) => setStatus(event.target.value as OrderStatus)}
          className="field"
        >
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>{statusLabels[status]}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="weightKg" className="field-label">Вес, кг</label>
          <input id="weightKg" name="weightKg" inputMode="decimal" value={weight} onChange={(event) => setWeight(event.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="shippingKzt" className="field-label">Доставка, ₸</label>
          <input id="shippingKzt" name="shippingKzt" inputMode="numeric" value={shipping} onChange={(event) => setShipping(event.target.value)} className="field" />
        </div>
      </div>
      {suggested !== null && String(suggested) !== shipping && (
        <button type="button" onClick={() => setShipping(String(suggested))} className="text-sm text-brand hover:underline">
          Подставить по тарифу: {formatKzt(suggested)}
        </button>
      )}

      <div>
        <label htmlFor="paymentUrl" className="field-label">Ссылка на оплату Kaspi</label>
        <input id="paymentUrl" name="paymentUrl" type="url" inputMode="url" defaultValue={initial.paymentUrl} placeholder="https://pay.kaspi.kz/…" className="field" />
        <p className="mt-1 hint">Клиент увидит кнопку «Оплатить в Kaspi» и QR-код, пока заказ ждёт оплаты. Можно оставить пустым, если счёт выставлен по номеру телефона.</p>
      </div>

      <div>
        <label htmlFor="eventNote" className="field-label">Сообщение клиенту</label>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {templates.map((template) => (
            <button
              key={template.label}
              type="button"
              onClick={() => {
                setNote(template.text);
                setStatus(template.status);
              }}
              className="rounded-full border border-line bg-paper px-3 py-1 text-xs font-medium hover:border-ink"
            >
              {template.label}
            </button>
          ))}
        </div>
        <textarea
          id="eventNote"
          name="eventNote"
          rows={3}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Например: счёт выставлен в Kaspi на номер +7…"
          className="field resize-none"
        />
        <p className="mt-1 hint">Появится в истории заказа у клиента.</p>
      </div>

      <div>
        <label htmlFor="adminNote" className="field-label">Внутренняя заметка</label>
        <textarea id="adminNote" name="adminNote" rows={2} defaultValue={initial.adminNote} className="field resize-none" />
        <p className="mt-1 hint">Видна только администраторам.</p>
      </div>

      <FormMessage state={state} />
      <button type="submit" disabled={isPending} className="btn-primary w-full">
        {isPending ? "Сохраняем…" : "Сохранить"}
      </button>
    </form>
  );
}
