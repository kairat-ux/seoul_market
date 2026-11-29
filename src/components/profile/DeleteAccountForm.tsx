"use client";

import { useActionState, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { deleteAccountAction, type DeleteAccountState } from "@/lib/actions/profile-actions";

interface DeleteAccountFormProps {
  locale: Locale;
  dict: Dictionary["profile"];
}

const INITIAL: DeleteAccountState = { status: "idle" };

/** Two steps on purpose: the row opens an explanation, and deletion needs a ticked box. */
export function DeleteAccountForm({ locale, dict }: DeleteAccountFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, action, isPending] = useActionState(deleteAccountAction.bind(null, locale), INITIAL);

  if (!isOpen) {
    return (
      <button type="button" onClick={() => setIsOpen(true)} className="tap flex w-full items-center justify-between px-5 py-4 text-left text-accent hover:bg-paper">
        {dict.delete}
        <span aria-hidden="true">›</span>
      </button>
    );
  }

  return (
    <form action={action} className="space-y-3 bg-accent-soft px-5 py-4">
      <p className="font-semibold text-accent">{dict.delete}</p>
      <p className="text-sm text-muted">{dict.deleteText}</p>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="confirm" className="mt-0.5 size-4 accent-accent" />
        {dict.deleteConfirm}
      </label>
      {state.status === "confirm_required" && <p role="alert" className="field-error">{dict.deleteConfirmRequired}</p>}
      {state.status === "active_orders" && <p role="alert" className="field-error">{dict.deleteActive}</p>}
      {state.status === "error" && <p role="alert" className="field-error">{dict.deleteError}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={isPending} className="btn bg-accent text-white hover:opacity-90">{dict.deleteButton}</button>
        <button type="button" onClick={() => setIsOpen(false)} className="btn-secondary">{dict.cancel}</button>
      </div>
    </form>
  );
}
