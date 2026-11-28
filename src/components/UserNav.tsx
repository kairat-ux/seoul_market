import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { logoutAction } from "@/lib/actions/auth-actions";
import { getCurrentUser } from "@/lib/auth";

interface UserNavProps {
  locale: Locale;
  dict: Dictionary["nav"];
}

/** Session-dependent part of the header. Rendered inside Suspense, see SiteHeader. */
export async function UserNav({ locale, dict }: UserNavProps) {
  const user = await getCurrentUser();

  if (!user) {
    return <LoginButton locale={locale} label={dict.login} />;
  }

  return (
    <div className="flex items-center gap-1">
      {user.role === "admin" && (
        <Link href="/admin" className="tap hidden items-center rounded-full px-3 text-sm font-medium text-muted hover:text-ink sm:inline-flex">
          {dict.admin}
        </Link>
      )}
      <Link href={`/${locale}/account`} className="tap inline-flex items-center rounded-full px-3 text-sm font-medium hover:text-brand">
        {dict.myOrders}
      </Link>
      <form action={logoutAction.bind(null, locale)}>
        <button type="submit" className="tap px-2 text-sm text-muted hover:text-ink">
          {dict.logout}
        </button>
      </form>
    </div>
  );
}

interface LoginButtonProps {
  locale: Locale;
  label: string;
}

export function LoginButton({ locale, label }: LoginButtonProps) {
  return (
    <Link href={`/${locale}/login`} className="tap inline-flex items-center rounded-full px-3 text-sm font-medium hover:text-brand">
      {label}
    </Link>
  );
}
