"use client";

import { useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import {
  requestLoginCodeAction,
  verifyLoginCodeAction,
  type AuthErrorCode,
} from "@/lib/actions/auth-actions";
import { maskPhoneInput } from "@/lib/phone-input";
import { CodeStep } from "./CodeStep";

interface AuthFormProps {
  locale: Locale;
  dict: Dictionary["auth"];
}

interface SentCode {
  phone: string;
  devCode: string | null;
}

/** Two steps: phone → code. New phones get an account automatically. */
export function AuthForm({ locale, dict }: AuthFormProps) {
  const next = useSearchParams().get("next") ?? "";
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState<SentCode | null>(null);
  const [error, setError] = useState<AuthErrorCode | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await requestLoginCodeAction(phone);
      if (result.ok) setSent({ phone: result.phone, devCode: result.devCode });
      else setError(result.error);
    });
  }

  if (sent) {
    return (
      <CodeStep
        phone={sent.phone}
        devCode={sent.devCode}
        dict={dict}
        submitLabel={dict.verify}
        onVerify={async (code) => (await verifyLoginCodeAction({ phone: sent.phone, code, locale, next })).error}
        onResend={() => requestLoginCodeAction(sent.phone)}
        onChangePhone={() => setSent(null)}
      />
    );
  }

  return (
    <form onSubmit={handleSendCode} className="space-y-4" noValidate>
      <div>
        <label htmlFor="phone" className="field-label">{dict.phone}</label>
        <input
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+7 700 000 00 00"
          value={phone}
          onChange={(event) => setPhone(maskPhoneInput(event.target.value))}
          aria-invalid={error === "invalid_phone" ? true : undefined}
          aria-describedby={error ? "phone-error" : undefined}
          className="field"
          required
        />
      </div>
      {error && (
        <p id="phone-error" role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">
          {dict.errors[error]}
        </p>
      )}
      <button type="submit" disabled={isPending || !phone.trim()} className="btn-primary w-full">
        {isPending ? dict.sending : dict.sendCode}
      </button>
    </form>
  );
}
