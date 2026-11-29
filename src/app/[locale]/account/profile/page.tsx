import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { LocaleSwitcher, LocaleSwitcherFallback } from "@/components/LocaleSwitcher";
import { ProfileForm } from "@/components/orders/ProfileForm";
import { AddAddressForm } from "@/components/profile/AddAddressForm";
import { AddressList } from "@/components/profile/AddressList";
import { DeleteAccountForm } from "@/components/profile/DeleteAccountForm";
import { format, isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { logoutAction } from "@/lib/actions/auth-actions";
import { listAddresses, MAX_ADDRESSES } from "@/lib/addresses-repo";
import { requireUser } from "@/lib/auth";
import { formatDate, formatPhone } from "@/lib/format";
import { initials } from "@/lib/initials";
import { getProfile } from "@/lib/users-repo";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/profile">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).profile.title, robots: { index: false } } : {};
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mt-10 mb-3 px-1 text-xs font-semibold tracking-wider text-muted uppercase">{children}</h2>;
}

const ROW = "px-5 py-4";

async function ProfileView({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.profile;
  const user = await requireUser(locale, `/${locale}/account/profile`);
  const [profile, addresses] = await Promise.all([getProfile(user.id), listAddresses(user.id)]);
  if (!profile) notFound();

  return (
    <>
      <div className="mt-8 flex items-center gap-4">
        <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-brand-soft text-xl font-bold text-brand">
          {initials(profile.name, profile.phone)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{profile.name || formatPhone(profile.phone)}</p>
          {profile.name && <p className="text-muted">{formatPhone(profile.phone)}</p>}
        </div>
      </div>

      <SectionTitle>{t.personal}</SectionTitle>
      <div className="card divide-y divide-line p-0">
        <div className={ROW}>
          <ProfileForm
            name={profile.name}
            labels={{ name: t.name, save: dict.account.profileSave, saved: dict.account.profileSaved, error: dict.account.profileError }}
          />
        </div>
        <div className={`${ROW} flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1`}>
          <span>{t.phone}</span>
          <span className="font-medium">{formatPhone(profile.phone)}</span>
          <p className="hint w-full">{t.phoneHint}</p>
        </div>
        <div className={`${ROW} flex flex-wrap items-center justify-between gap-3`}>
          <span>{t.language}</span>
          <Suspense fallback={<LocaleSwitcherFallback current={locale} />}>
            <LocaleSwitcher current={locale} />
          </Suspense>
        </div>
      </div>
      <p className="hint mt-2 px-1">{format(t.since, { date: formatDate(profile.createdAt) })}</p>

      <SectionTitle>{t.delivery}</SectionTitle>
      <div className="card divide-y divide-line p-0">
        <div className={`${ROW} space-y-4`}>
          <h3 className="font-semibold">{t.addresses}</h3>
          <AddressList addresses={addresses} dict={t} />
          <AddAddressForm
            locale={locale}
            dict={t}
            otherCityLabel={dict.checkout.cityOther}
            isFull={addresses.length >= MAX_ADDRESSES}
            max={MAX_ADDRESSES}
          />
        </div>
        <Link href={`/${locale}/account`} className={`${ROW} flex items-center justify-between hover:bg-paper`}>
          <span>
            <span className="block">{t.orders}</span>
            <span className="text-sm text-muted">{t.ordersText}</span>
          </span>
          <span aria-hidden="true">›</span>
        </Link>
      </div>
      <p className="hint mt-2 px-1">{t.addressesNote} {t.pickupNote}</p>

      <SectionTitle>{t.accountTitle}</SectionTitle>
      <div className="card divide-y divide-line overflow-hidden p-0">
        <form action={logoutAction.bind(null, locale)}>
          <button type="submit" className={`${ROW} tap flex w-full items-center justify-between text-left hover:bg-paper`}>
            {t.logout}
            <span aria-hidden="true">›</span>
          </button>
        </form>
        {profile.role !== "admin" && <DeleteAccountForm locale={locale} dict={t} />}
      </div>
    </>
  );
}

export default async function ProfilePage({ params }: PageProps<"/[locale]/account/profile">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <div className="container-page max-w-3xl py-12">
      <h1 className="page-title">{getDictionary(locale).profile.title}</h1>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-3xl bg-surface" />}>
        <ProfileView locale={locale} />
      </Suspense>
    </div>
  );
}
