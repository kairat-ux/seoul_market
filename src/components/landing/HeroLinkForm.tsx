"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/config";
import { ArrowIcon } from "../icons";

interface HeroLinkFormProps {
  locale: Locale;
  label: string;
  placeholder: string;
  button: string;
}

/** Sends the pasted link to checkout, where it is fetched and added as the first item. */
export function HeroLinkForm({ locale, label, placeholder, button }: HeroLinkFormProps) {
  const router = useRouter();
  const [url, setUrl] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = url.trim();
    const query = trimmed ? `?url=${encodeURIComponent(trimmed)}` : "";
    router.push(`/${locale}/order${query}`);
  }

  return (
    <form onSubmit={handleSubmit} className="card flex flex-col gap-2 p-2 shadow-sm sm:flex-row">
      <label htmlFor="hero-link" className="sr-only">
        {label}
      </label>
      <input
        id="hero-link"
        type="url"
        inputMode="url"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 rounded-2xl bg-transparent px-4 py-3 text-base outline-none placeholder:text-muted/60"
      />
      <button type="submit" className="btn-primary shrink-0">
        {button}
        <ArrowIcon width={18} height={18} />
      </button>
    </form>
  );
}
