"use client";

import { useActionState } from "react";
import { updateProfileAction, type ProfileState } from "@/lib/actions/profile-actions";

interface ProfileFormProps {
  name: string;
  labels: { name: string; save: string; saved: string; error: string };
}

const INITIAL: ProfileState = { status: "idle" };

/** The editable name row of the profile page. */
export function ProfileForm({ name, labels }: ProfileFormProps) {
  const [state, action, isPending] = useActionState(updateProfileAction, INITIAL);

  return (
    <form action={action}>
      <label htmlFor="profile-name" className="field-label">{labels.name}</label>
      <div className="flex gap-2">
        <input id="profile-name" name="name" defaultValue={name} autoComplete="name" maxLength={80} className="field" required />
        <button type="submit" disabled={isPending} className="btn-secondary shrink-0">{labels.save}</button>
      </div>
      {state.status === "saved" && <p role="status" className="mt-1.5 text-sm text-ok">{labels.saved}</p>}
      {state.status === "error" && <p role="alert" className="field-error">{labels.error}</p>}
    </form>
  );
}
