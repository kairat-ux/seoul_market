import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { format } from "@/i18n/config";
import { switchAccountAction } from "@/lib/actions/auth-actions";
import { getCurrentUser } from "@/lib/auth";
import { formatPhone } from "@/lib/format";
import { AuthForm } from "./AuthForm";

interface SignedInGateProps {
  locale: Locale;
  dict: Dictionary["auth"];
}

/**
 * Shows the login form only to guests. A signed-in visitor sees who they are and can switch numbers
 * explicitly, so the header never contradicts the form. Reads the cookie: render inside Suspense.
 */
export async function SignedInGate({ locale, dict }: SignedInGateProps) {
  const user = await getCurrentUser();
  if (!user) return <AuthForm locale={locale} dict={dict} />;

  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-paper px-4 py-3 text-sm">{format(dict.signedInAs, { phone: formatPhone(user.phone) })}</p>
      <Link href={user.role === "admin" ? "/admin" : `/${locale}/account`} className="btn-primary w-full">
        {user.role === "admin" ? dict.toAdmin : dict.toAccount}
      </Link>
      <form action={switchAccountAction.bind(null, locale)}>
        <button type="submit" className="btn-secondary w-full">{dict.switchAccount}</button>
      </form>
    </div>
  );
}
