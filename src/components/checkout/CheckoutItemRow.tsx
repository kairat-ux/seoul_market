"use client";

import { format } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatKzt } from "@/lib/format";
import { ITEM_KINDS, isItemKind } from "@/lib/parcel";
import { BoxIcon, ExternalIcon } from "../icons";
import { type DraftItem, isInvalidWholeNumber, parseWholeNumber } from "./types";

interface CheckoutItemRowProps {
  item: DraftItem;
  dict: Dictionary["checkout"];
  kindNames: Dictionary["itemKinds"];
  krwToKzt: number;
  onChange: (key: string, patch: Partial<DraftItem>) => void;
  onRemove: (key: string) => void;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function CheckoutItemRow({ item, dict, kindNames, krwToKzt, onChange, onRemove }: CheckoutItemRowProps) {
  const id = (field: string) => `${item.key}-${field}`;
  const isMissing = (value: string) => item.needsManual && !value.trim();
  const highlight = (value: string) => (isMissing(value) ? " !border-warn ring-4 ring-warn/10" : "");
  const unitKrw = parseWholeNumber(item.priceKrw);
  const quantity = parseWholeNumber(item.quantity);
  const lineKzt = unitKrw > 0 && quantity > 0 ? Math.ceil(unitKrw * quantity * krwToKzt) : null;
  const priceInvalid = isInvalidWholeNumber(item.priceKrw);

  return (
    <li className="card p-4 sm:p-5">
      <div className="flex gap-4">
        <div className="hidden size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-paper text-muted sm:grid">
          {item.imageUrl ? (
            // External shop images: plain <img> avoids configuring every shop domain for next/image.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.imageUrl} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <BoxIcon width={28} height={28} />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-center gap-1 text-[13px] text-muted hover:text-ink">
              <span className="truncate">{hostOf(item.url)}</span>
              <ExternalIcon width={12} height={12} className="shrink-0" />
            </a>
            <button type="button" onClick={() => onRemove(item.key)} className="tap -mt-3 -mr-2 px-2 text-[13px] font-medium text-accent hover:underline">
              {dict.remove}
            </button>
          </div>

          <div>
            <label htmlFor={id("title")} className="sr-only">{dict.itemTitle}</label>
            <input
              id={id("title")}
              value={item.title}
              onChange={(event) => onChange(item.key, { title: event.target.value })}
              placeholder={dict.itemTitle}
              autoFocus={isMissing(item.title)}
              className={`field !py-2.5${highlight(item.title)}`}
            />
          </div>
          {item.needsManual && (isMissing(item.title) || isMissing(item.priceKrw)) && <p className="hint !text-warn">{dict.manualHint}</p>}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor={id("size")} className="mb-1 block hint">{dict.size}</label>
              <input id={id("size")} value={item.size} onChange={(event) => onChange(item.key, { size: event.target.value })} placeholder="M / 270" className="field !py-2.5" />
            </div>
            <div>
              <label htmlFor={id("color")} className="mb-1 block hint">{dict.color}</label>
              <input id={id("color")} value={item.color} onChange={(event) => onChange(item.key, { color: event.target.value })} className="field !py-2.5" />
            </div>
            <div className="col-span-2">
              <label htmlFor={id("note")} className="mb-1 block hint">{dict.note}</label>
              <input id={id("note")} value={item.note} onChange={(event) => onChange(item.key, { note: event.target.value })} placeholder={dict.notePlaceholder} className="field !py-2.5" />
            </div>
          </div>

          <div className="grid grid-cols-[80px_1fr] gap-3 sm:grid-cols-[1fr_90px_160px]">
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor={id("kind")} className="mb-1 block hint">{dict.kind}</label>
              <select
                id={id("kind")}
                value={item.kind}
                onChange={(event) => isItemKind(event.target.value) && onChange(item.key, { kind: event.target.value })}
                className="field !py-2.5"
              >
                {ITEM_KINDS.map((kind) => (
                  <option key={kind} value={kind}>{kindNames[kind]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={id("qty")} className="mb-1 block hint">{dict.quantity}</label>
              <input id={id("qty")} inputMode="numeric" value={item.quantity} onChange={(event) => onChange(item.key, { quantity: event.target.value })} className="field !py-2.5" />
            </div>
            <div>
              <label htmlFor={id("price")} className="mb-1 block hint">{dict.priceKrw}</label>
              <input
                id={id("price")}
                inputMode="numeric"
                value={item.priceKrw}
                onChange={(event) => onChange(item.key, { priceKrw: event.target.value })}
                aria-invalid={priceInvalid}
                aria-describedby={priceInvalid ? id("price-error") : undefined}
                className={`field !py-2.5${priceInvalid ? " !border-accent ring-4 ring-accent/10" : highlight(item.priceKrw)}`}
              />
              {!priceInvalid && (
                <p className="mt-1 min-h-5 text-[13px] font-medium text-brand">
                  {lineKzt !== null ? format(dict.approxKzt, { kzt: formatKzt(lineKzt) }) : ""}
                </p>
              )}
            </div>
          </div>
          {priceInvalid && (
            <p id={id("price-error")} className="mt-2 rounded-xl bg-accent-soft px-3 py-2 text-[13px] font-medium text-accent">
              {dict.priceInvalid}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}
