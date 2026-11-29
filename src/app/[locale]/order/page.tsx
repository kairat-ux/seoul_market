import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import type { DraftItem } from "@/components/checkout/types";
import { getDefaultAddress } from "@/lib/addresses-repo";
import { getCurrentUser } from "@/lib/auth";
import { getOrderForUser } from "@/lib/orders-repo";
import { splitOptions } from "@/lib/parcel";
import { getCachedTariffs } from "@/lib/tariffs-cache";

export async function generateMetadata({ params }: PageProps<"/[locale]/order">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).checkout.title, robots: { index: false } } : {};
}

interface CheckoutLoaderProps {
  locale: Locale;
  searchParams: PageProps<"/[locale]/order">["searchParams"];
}

/** "Repeat order": the customer's own earlier order, turned back into editable checkout items. */
async function loadRepeatItems(userId: string | undefined, repeat: unknown): Promise<DraftItem[] | null> {
  const orderId = Number(repeat);
  if (!userId || !Number.isInteger(orderId) || orderId <= 0) return null;
  const order = await getOrderForUser(orderId, userId);
  if (!order) return null;
  return order.items.map((item) => ({
    key: `repeat-${item.id}`,
    url: item.url,
    title: item.title,
    imageUrl: item.imageUrl,
    ...splitOptions(item.options),
    kind: "other",
    quantity: String(item.quantity),
    priceKrw: String(item.priceKrw),
  }));
}

async function CheckoutLoader({ locale, searchParams }: CheckoutLoaderProps) {
  const { url, repeat } = await searchParams;
  const initialUrl = typeof url === "string" ? url : null;
  // Guests may build an order; they confirm their phone by SMS code on submit.
  const [user, tariffs] = await Promise.all([getCurrentUser(), getCachedTariffs()]);
  const [initialItems, savedAddress] = await Promise.all([
    loadRepeatItems(user?.id, repeat),
    user ? getDefaultAddress(user.id) : null,
  ]);
  const dict = getDictionary(locale);

  return (
    <CheckoutForm
      locale={locale}
      dict={dict.checkout}
      authDict={dict.auth}
      kindNames={dict.itemKinds}
      tariffs={tariffs}
      initialUrl={initialUrl}
      initialItems={initialItems}
      defaults={{
        name: user?.name ?? "",
        phone: user?.phone ?? "",
        city: savedAddress?.city ?? "",
        address: savedAddress?.address ?? "",
      }}
    />
  );
}

export default async function OrderPage({ params, searchParams }: PageProps<"/[locale]/order">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale).checkout;

  return (
    <div className="container-page py-12">
      <h1 className="page-title">{dict.title}</h1>
      <p className="mt-3 mb-8 max-w-2xl text-muted">{dict.text}</p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" />}>
        <CheckoutLoader locale={locale} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
