"use client";

import { useActionState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { updateProfileAction, type ProfileState } from "@/lib/actions/profile-actions";
import { formatPhone } from "@/lib/format";

interface ProfileFormProps {
  name: string;
  phone: string;
  dict: Dictionary["account"];
}

const INITIAL: ProfileState = { status: "idle" };

export function ProfileForm({ name, phone, dict }: ProfileFormProps) {
  const [state, action, isPending] = useActionState(updateProfileAction, INITIAL);

  return (
    <form action={action} className="card space-y-4 p-5">
      <h2 className="font-bold">{dict.profileTitle}</h2>
      <div>
        <label htmlFor="profile-name" className="field-label">{dict.profileName}</label>
        <input id="profile-name" name="name" defaultValue={name} autoComplete="name" className="field" required />
      </div>
      <p className="text-sm">
        <span className="text-muted">{dict.profilePhone}:</span> {formatPhone(phone)}
      </p>
      {state.status === "saved" && <p role="status" className="text-sm text-ok">{dict.profileSaved}</p>}
      {state.status === "error" && <p role="alert" className="text-sm text-accent">{dict.profileError}</p>}
      <button type="submit" disabled={isPending} className="btn-secondary w-full">{dict.profileSave}</button>
    </form>
  );
}
