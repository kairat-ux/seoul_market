"use client";

import { useSearchParams } from "next/navigation";

/** Shown on the home page after the account-deletion redirect (?deleted=1). */
export function AccountDeletedNotice({ message }: { message: string }) {
  if (useSearchParams().get("deleted") !== "1") return null;
  return (
    <div className="container-page pt-6">
      <p role="status" className="rounded-2xl bg-ok-soft p-4 text-sm font-medium text-ok">{message}</p>
    </div>
  );
}
