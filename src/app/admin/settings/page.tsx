import { TariffsForm } from "@/components/admin/TariffsForm";
import { requireAdmin } from "@/lib/auth";
import { getTariffs } from "@/lib/settings-repo";

/** Admin pages read the session and live data on every request. */
export const instant = false;

export default async function AdminSettingsPage() {
  await requireAdmin();
  const tariffs = await getTariffs();

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Тарифы и курсы</h1>
      <p className="mt-2 mb-6 max-w-2xl text-sm text-muted">
        Используются в калькуляторе на сайте и при оформлении новых заказов. Уже созданные заказы не пересчитываются.
      </p>
      <TariffsForm tariffs={tariffs} />
    </>
  );
}
