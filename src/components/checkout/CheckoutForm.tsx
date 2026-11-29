"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { format, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import type { AuthErrorCode } from "@/lib/actions/auth-actions";
import { submitOrderAction, type OrderErrorCode, type SubmitOrderResult } from "@/lib/actions/order-actions";
import { formatKrw, formatUsd } from "@/lib/format";
import type { Tariffs } from "@/lib/pricing";
import { CodeStep } from "../auth/CodeStep";
import { CheckoutItemRow } from "./CheckoutItemRow";
import { ContactFields } from "./ContactFields";
import { OrderSummary } from "./OrderSummary";
import { buildOrderPayload, parseWholeNumber, type DraftItem } from "./types";
import { useCheckoutDraft } from "./useCheckoutDraft";
import { useProductPreview } from "./useProductPreview";

interface CheckoutFormProps {
  locale: Locale;
  dict: Dictionary["checkout"];
  authDict: Dictionary["auth"];
  kindNames: Dictionary["itemKinds"];
  tariffs: Tariffs;
  initialUrl: string | null;
  initialItems: DraftItem[] | null;
  /** From the account: name, phone and the saved default delivery address (city empty when none). */
  defaults: { name: string; phone: string; city: string; address: string };
}

type Notice = "fetchFailed" | "fetchPartial" | null;

/** The shop showed dollars; the price field holds our won estimate. */
interface ConvertedPrice {
  usd: number;
  krw: number;
}

interface PendingCode {
  phone: string;
  devCode: string | null;
}

const AUTH_ERRORS: readonly string[] = ["invalid_code", "expired_code", "too_many", "cooldown", "hourly_limit", "sms_unavailable", "generic"];

function toAuthError(error: OrderErrorCode): AuthErrorCode {
  return AUTH_ERRORS.includes(error) ? (error as AuthErrorCode) : "generic";
}

function newKey(): string {
  return `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function CheckoutForm(props: CheckoutFormProps) {
  const { locale, dict, authDict, kindNames, tariffs, initialUrl, initialItems, defaults } = props;
  const draftDefaults = useMemo(() => ({ ...defaults, city: defaults.city || dict.cityDefault }), [defaults, dict.cityDefault]);
  const { items, setItems, contact, setContact, isRestored, reset } = useCheckoutDraft({ initialItems, defaults: draftDefaults });
  const [link, setLink] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [converted, setConverted] = useState<ConvertedPrice | null>(null);
  const [error, setError] = useState<OrderErrorCode | null>(null);
  const [pendingCode, setPendingCode] = useState<PendingCode | null>(null);
  const [isSubmitting, startSubmit] = useTransition();
  const preview = useProductPreview();
  const didLoadInitial = useRef(false);

  async function addLink(rawUrl: string) {
    const url = rawUrl.trim();
    if (!url) return;
    setNotice(null);
    setConverted(null);
    const meta = await preview.load(url);
    const item: DraftItem = {
      key: newKey(),
      url,
      title: meta?.title ?? "",
      imageUrl: meta?.imageUrl ?? null,
      size: "",
      color: "",
      note: "",
      kind: "other",
      quantity: "1",
      priceKrw: meta?.priceKrw ? String(meta.priceKrw) : "",
      needsManual: !meta?.title || !meta.priceKrw,
    };
    setItems((current) => [...current, item]);
    setLink("");
    if (!meta) setNotice("fetchFailed");
    else if (!meta.priceKrw) setNotice("fetchPartial");
    else if (meta.priceUsd !== null) setConverted({ usd: meta.priceUsd, krw: meta.priceKrw });
  }

  useEffect(() => {
    if (!initialUrl || didLoadInitial.current) return;
    didLoadInitial.current = true;
    void addLink(initialUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once for the link passed from the landing page
  }, [initialUrl]);

  const updateItem = (key: string, patch: Partial<DraftItem>) =>
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  const removeItem = (key: string) => setItems((current) => current.filter((item) => item.key !== key));

  /** Submitting is consent (the text under the button says so); guests then confirm the phone. */
  const send = (code?: string): Promise<SubmitOrderResult> =>
    submitOrderAction({ locale, order: buildOrderPayload(contact, items), hasConsent: true, code });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (items.length === 0) return setError("no_items");
    const hasInvalidItem = items.some(
      (item) => !item.title.trim() || !(parseWholeNumber(item.priceKrw) > 0) || !(parseWholeNumber(item.quantity) > 0),
    );
    if (hasInvalidItem) return setError("invalid");

    startSubmit(async () => {
      const result = await send();
      if (result.status === "code_sent") setPendingCode({ phone: result.phone, devCode: result.devCode });
      else setError(result.error);
    });
  }

  const errorText = error ? (error in dict.errors ? dict.errors[error as keyof typeof dict.errors] : authDict.errors[toAuthError(error)]) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:gap-8">
      <div className="space-y-4">
        {isRestored && (
          <p className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-brand-soft px-4 py-3 text-sm">
            {dict.draftRestored}
            <button type="button" onClick={reset} className="tap font-medium text-brand hover:underline">{dict.draftClear}</button>
          </p>
        )}
        <form onSubmit={(event) => { event.preventDefault(); void addLink(link); }} className="card p-4 sm:p-5">
          <label htmlFor="item-link" className="field-label">{dict.linkLabel}</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="item-link" type="url" inputMode="url" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://" className="field" />
            <button type="submit" disabled={preview.isLoading || !link.trim()} className="btn-primary shrink-0">
              {preview.isLoading ? dict.fetching : dict.fetch}
            </button>
          </div>
          {notice && <p className="mt-3 rounded-xl bg-warn-soft px-4 py-2.5 text-sm text-warn">{dict[notice]}</p>}
          {converted && (
            <p className="mt-3 rounded-xl bg-warn-soft px-4 py-2.5 text-sm text-warn">
              {format(dict.fetchConverted, { usd: formatUsd(converted.usd), krw: formatKrw(converted.krw) })}
            </p>
          )}
        </form>

        {items.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-line px-6 py-10 text-center text-muted">
            {preview.isLoading ? dict.fetching : dict.empty}
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <CheckoutItemRow
                key={item.key}
                item={item}
                dict={dict}
                kindNames={kindNames}
                krwToKzt={tariffs.krwToKzt}
                onChange={updateItem}
                onRemove={removeItem}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="card h-fit space-y-4 p-5 sm:p-6 lg:sticky lg:top-24">
        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="text-lg font-bold">{dict.contacts}</h2>
          <fieldset disabled={pendingCode !== null} className="space-y-4 disabled:opacity-70">
            <ContactFields locale={locale} dict={dict} contact={contact} onChange={(patch) => setContact((current) => ({ ...current, ...patch }))} />
          </fieldset>
          <OrderSummary items={items} tariffs={tariffs} dict={dict} />

          {pendingCode === null && (
            <>
              {errorText && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">{errorText}</p>}
              <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
                {isSubmitting ? dict.submitting : dict.submit}
              </button>
              <p className="hint text-center">
                {dict.consentText}{" "}
                <a href={`/${locale}/privacy`} target="_blank" rel="noopener" className="text-brand hover:underline">{dict.privacyLink}</a>
              </p>
            </>
          )}
        </form>

        {pendingCode && (
          <div className="space-y-2 border-t border-line pt-4">
            <h3 className="font-semibold">{dict.codeTitle}</h3>
            <p className="text-sm text-muted">{dict.codeText}</p>
            <CodeStep
              phone={pendingCode.phone}
              devCode={pendingCode.devCode}
              dict={authDict}
              submitLabel={dict.confirm}
              onVerify={async (code) => {
                const result = await send(code);
                return result.status === "error" ? toAuthError(result.error) : null;
              }}
              onResend={async () => {
                const result = await send();
                return result.status === "code_sent"
                  ? { ok: true, phone: result.phone, devCode: result.devCode }
                  : { ok: false, error: toAuthError(result.error) };
              }}
              onChangePhone={() => setPendingCode(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
