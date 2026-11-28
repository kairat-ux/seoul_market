import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { SignedInGate } from "./SignedInGate";

interface AuthPageProps {
  locale: Locale;
  dict: Dictionary["auth"];
}

export function AuthPage({ locale, dict }: AuthPageProps) {
  return (
    <div className="container-page flex justify-center py-16">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight">{dict.loginTitle}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">{dict.loginText}</p>
        <Suspense fallback={<div className="h-40" />}>
          <SignedInGate locale={locale} dict={dict} />
        </Suspense>
      </div>
    </div>
  );
}
