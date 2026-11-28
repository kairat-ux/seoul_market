import type { AdminFormState } from "@/lib/actions/admin-actions";

export function FormMessage({ state }: { state: AdminFormState }) {
  if (!state.message) return null;
  const tone = state.status === "saved" ? "bg-ok-soft text-ok" : "bg-accent-soft text-accent";
  return (
    <p role="status" className={`rounded-xl px-4 py-2.5 text-sm ${tone}`}>
      {state.message}
    </p>
  );
}
