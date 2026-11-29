"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { cityNames, isPickupCity } from "@/lib/cities";
import { maskPhoneInput } from "@/lib/phone-input";
import type { ContactDraft } from "./types";

interface ContactFieldsProps {
  locale: Locale;
  dict: Dictionary["checkout"];
  contact: ContactDraft;
  onChange: (patch: Partial<ContactDraft>) => void;
}

const OTHER = "__other__";

export function ContactFields({ locale, dict, contact, onChange }: ContactFieldsProps) {
  const cities = cityNames(locale);
  const isListed = cities.includes(contact.city);
  const [isOther, setIsOther] = useState(!isListed && contact.city !== "");

  return (
    <>
      <div>
        <label htmlFor="contact-name" className="field-label">{dict.name}</label>
        <input id="contact-name" autoComplete="name" value={contact.name} onChange={(event) => onChange({ name: event.target.value })} className="field" required />
      </div>
      <div>
        <label htmlFor="contact-phone" className="field-label">{dict.phone}</label>
        <input
          id="contact-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+7 700 000 00 00"
          value={maskPhoneInput(contact.phone)}
          onChange={(event) => onChange({ phone: maskPhoneInput(event.target.value) })}
          className="field"
          required
        />
      </div>
      <div>
        <label htmlFor="contact-city" className="field-label">{dict.city}</label>
        <select
          id="contact-city"
          value={isOther ? OTHER : contact.city}
          onChange={(event) => {
            const value = event.target.value;
            setIsOther(value === OTHER);
            onChange({ city: value === OTHER ? "" : value });
          }}
          className="field"
        >
          {cities.map((city) => (
            <option key={city} value={city}>{city}</option>
          ))}
          <option value={OTHER}>{dict.cityOther}</option>
        </select>
        {isOther && (
          <input
            aria-label={dict.cityOtherLabel}
            placeholder={dict.cityOtherLabel}
            value={contact.city}
            onChange={(event) => onChange({ city: event.target.value })}
            className="field mt-2"
            required
          />
        )}
        {contact.city && !isPickupCity(contact.city) && <p className="mt-1.5 hint">{dict.cityCourier}</p>}
      </div>
      {contact.city && !isPickupCity(contact.city) && (
        <div>
          <label htmlFor="contact-address" className="field-label">{dict.address}</label>
          <input
            id="contact-address"
            autoComplete="street-address"
            maxLength={200}
            value={contact.address}
            onChange={(event) => onChange({ address: event.target.value })}
            className="field"
          />
          <p className="mt-1.5 hint">{dict.addressHint}</p>
        </div>
      )}
      <div>
        <label htmlFor="contact-comment" className="field-label">{dict.comment}</label>
        <textarea id="contact-comment" rows={2} value={contact.comment} onChange={(event) => onChange({ comment: event.target.value })} className="field resize-none" />
      </div>
    </>
  );
}
