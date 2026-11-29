"use client";

import { useActionState, useState } from "react";
import { format, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { addAddressAction, type AddressFormState } from "@/lib/actions/profile-actions";
import { cityNames } from "@/lib/cities";

interface AddAddressFormProps {
  locale: Locale;
  dict: Dictionary["profile"];
  otherCityLabel: string;
  isFull: boolean;
  max: number;
}

const INITIAL: AddressFormState = { status: "idle" };
const OTHER = "__other__";

/** "+ Add address" button that unfolds into a city + street form. */
export function AddAddressForm({ locale, dict, otherCityLabel, isFull, max }: AddAddressFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, action, isPending] = useActionState(async (prev: AddressFormState, data: FormData) => {
    const next = await addAddressAction(prev, data);
    if (next.status === "saved") setIsOpen(false);
    return next;
  }, INITIAL);
  const [cityChoice, setCityChoice] = useState(cityNames(locale)[0]);

  if (!isOpen) {
    return (
      <div>
        <button type="button" onClick={() => setIsOpen(true)} disabled={isFull} className="btn-secondary">
          + {dict.addTitle}
        </button>
        {state.status === "saved" && <p role="status" className="mt-2 text-sm text-ok">{dict.saved}</p>}
        {isFull && <p className="hint mt-2">{format(dict.limit, { max })}</p>}
      </div>
    );
  }

  const isOther = cityChoice === OTHER;
  return (
    <form action={action} className="space-y-3 rounded-2xl bg-paper p-4">
      <p className="font-semibold">{dict.addTitle}</p>
      <div>
        <label htmlFor="address-city" className="field-label">{dict.city}</label>
        <select
          id="address-city"
          name={isOther ? undefined : "city"}
          value={cityChoice}
          onChange={(event) => setCityChoice(event.target.value)}
          className="field"
        >
          {cityNames(locale).map((city) => (
            <option key={city} value={city}>{city}</option>
          ))}
          <option value={OTHER}>{otherCityLabel}</option>
        </select>
        {isOther && <input name="city" aria-label={dict.city} maxLength={80} className="field mt-2" required />}
      </div>
      <div>
        <label htmlFor="address-line" className="field-label">{dict.address}</label>
        <input id="address-line" name="address" placeholder={dict.addressPlaceholder} autoComplete="street-address" maxLength={200} className="field" required />
      </div>
      {state.status === "invalid" && <p role="alert" className="field-error">{dict.invalid}</p>}
      {state.status === "limit" && <p role="alert" className="field-error">{format(dict.limit, { max })}</p>}
      {state.status === "error" && <p role="alert" className="field-error">{dict.error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={isPending} className="btn-primary">{dict.add}</button>
        <button type="button" onClick={() => setIsOpen(false)} className="btn-secondary">{dict.cancel}</button>
      </div>
    </form>
  );
}
