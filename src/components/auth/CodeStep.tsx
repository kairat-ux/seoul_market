"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { format } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import type { AuthErrorCode, RequestCodeResult } from "@/lib/actions/auth-actions";
import { formatPhone } from "@/lib/format";

const RESEND_SECONDS = 60;

interface CodeStepProps {
  phone: string;
  devCode: string | null;
  dict: Dictionary["auth"];
  submitLabel: string;
  /** Resolves with an error code, or never resolves on success (the action redirects). */
  onVerify: (code: string) => Promise<AuthErrorCode | null>;
  onResend: () => Promise<RequestCodeResult>;
  onChangePhone: () => void;
}

/** "Enter the code from SMS" step with resend countdown. Shared by login and checkout. */
export function CodeStep({ phone, devCode: initialDevCode, dict, submitLabel, onVerify, onResend, onChangePhone }: CodeStepProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<AuthErrorCode | null>(null);
  const [devCode, setDevCode] = useState(initialDevCode);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => setError(await onVerify(code)));
  }

  function handleResend() {
    setError(null);
    startTransition(async () => {
      const result = await onResend();
      if (result.ok) {
        setDevCode(result.devCode);
        setSecondsLeft(RESEND_SECONDS);
      } else {
        setError(result.error);
        setSecondsLeft(result.retryInSec ?? 0);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <p className="text-sm text-muted">
        {format(dict.codeSentTo, { phone: formatPhone(phone) })}{" "}
        <button type="button" onClick={onChangePhone} className="font-medium text-brand hover:underline">
          {dict.changePhone}
        </button>
      </p>
      {devCode && <p className="rounded-xl bg-warn-soft px-4 py-2.5 text-sm text-warn">{format(dict.devCode, { code: devCode })}</p>}

      <div>
        <label htmlFor="login-code" className="field-label">{dict.codeLabel}</label>
        <input
          id="login-code"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/[^\d\s]/g, "").slice(0, 7))}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          placeholder="000000"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "login-code-error" : undefined}
          className="field text-center font-display text-2xl tracking-[0.4em]"
        />
      </div>

      {error && (
        <p id="login-code-error" role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">
          {dict.errors[error]}
        </p>
      )}

      <button type="submit" disabled={isPending || code.replace(/\s/g, "").length !== 6} className="btn-primary w-full">
        {isPending ? dict.verifying : submitLabel}
      </button>

      <p className="text-center text-sm text-muted">
        {secondsLeft > 0 ? (
          format(dict.resendIn, { sec: secondsLeft })
        ) : (
          <button type="button" onClick={handleResend} disabled={isPending} className="font-medium text-brand hover:underline">
            {dict.resend}
          </button>
        )}
      </p>
    </form>
  );
}
