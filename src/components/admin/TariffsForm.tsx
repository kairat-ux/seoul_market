"use client";

import { useActionState } from "react";
import { saveTariffsAction, type AdminFormState } from "@/lib/actions/admin-actions";
import type { Tariffs } from "@/lib/pricing";
import { FormMessage } from "./FormMessage";

const FIELDS: ReadonlyArray<{ name: keyof Tariffs; label: string; hint: string }> = [
  { name: "krwToKzt", label: "Курс: тенге за 1 вону", hint: "Например, 0.37" },
  { name: "usdToKzt", label: "Курс: тенге за 1 доллар", hint: "Для расчёта авиадоставки" },
  { name: "serviceFeePercent", label: "Комиссия, %", hint: "От стоимости товара и доставки по Корее" },
  { name: "minServiceFeeKzt", label: "Минимальная комиссия, ₸", hint: "За один заказ" },
  { name: "koreaShippingKrw", label: "Доставка по Корее, ₩", hint: "Добавляется к каждому заказу" },
  { name: "shippingUsdPerKg", label: "Авиадоставка, $ за кг", hint: "Оплачивается при получении" },
];

const INITIAL_STATE: AdminFormState = { status: "idle", message: null };

export function TariffsForm({ tariffs }: { tariffs: Tariffs }) {
  const [state, formAction, isPending] = useActionState(saveTariffsAction, INITIAL_STATE);

  return (
    <form action={formAction} className="card max-w-2xl space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.name}>
            <label htmlFor={field.name} className="field-label">{field.label}</label>
            <input id={field.name} name={field.name} inputMode="decimal" defaultValue={tariffs[field.name]} className="field" required />
            <p className="mt-1 hint">{field.hint}</p>
          </div>
        ))}
      </div>
      <FormMessage state={state} />
      <button type="submit" disabled={isPending} className="btn-primary">
        {isPending ? "Сохраняем…" : "Сохранить тарифы"}
      </button>
    </form>
  );
}
