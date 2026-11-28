import Link from "next/link";
import { COMPANY } from "@/content/company";
import { format, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatPhone, whatsappLink } from "@/lib/format";
import { WhatsAppIcon } from "./icons";
import { Logo } from "./Logo";

const SUPPORT_DIGITS = (process.env.NEXT_PUBLIC_WHATSAPP_PHONE ?? "").replace(/\D/g, "");
const SUPPORT_PHONE = SUPPORT_DIGITS ? `+${SUPPORT_DIGITS}` : "";

interface SiteFooterProps {
  locale: Locale;
  dict: Dictionary;
}

export function SiteFooter({ locale, dict }: SiteFooterProps) {
  const home = `/${locale}`;
  return (
    <footer className="mt-12 border-t border-line bg-surface pb-24 sm:pb-0">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="max-w-sm space-y-4">
          <Logo href={home} />
          <p className="text-sm text-muted">{dict.footer.tagline}</p>
        </div>
        <nav className="flex flex-col gap-2.5 text-sm">
          <Link href={`${home}#how`} className="text-muted hover:text-ink">{dict.nav.how}</Link>
          <Link href={`${home}/brands`} className="text-muted hover:text-ink">{dict.nav.brands}</Link>
          <Link href={`${home}#calculator`} className="text-muted hover:text-ink">{dict.nav.calculator}</Link>
          <Link href={`${home}/order`} className="text-muted hover:text-ink">{dict.nav.order}</Link>
        </nav>
        <div className="flex flex-col gap-2.5 text-sm">
          <span className="font-semibold">{dict.footer.contacts}</span>
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-muted hover:text-ink">
            <WhatsAppIcon className="text-[#1fa855]" /> WhatsApp
          </a>
          {SUPPORT_PHONE && (
            <a href={`tel:${SUPPORT_PHONE}`} className="text-muted hover:text-ink">
              {formatPhone(SUPPORT_PHONE)}
            </a>
          )}
          {COMPANY.telegramUrl && (
            <a href={COMPANY.telegramUrl} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-ink">Telegram</a>
          )}
          {COMPANY.instagramUrl && (
            <a href={COMPANY.instagramUrl} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-ink">Instagram</a>
          )}
          {COMPANY.email && (
            <a href={`mailto:${COMPANY.email}`} className="text-muted hover:text-ink">{COMPANY.email}</a>
          )}
          <p className="text-muted">{dict.footer.hours}: {COMPANY.hours[locale]}</p>
          {COMPANY.pickupAddress[locale] && <p className="text-muted">{COMPANY.pickupAddress[locale]}</p>}
          <Link href={`${home}/privacy`} className="text-muted hover:text-ink">{dict.footer.privacy}</Link>
          <Link href={`${home}/offer`} className="text-muted hover:text-ink">{dict.footer.offer}</Link>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="container-page py-5 text-xs text-muted">
          © {COMPANY.legalName || "Seoul Market"}
          {COMPANY.bin && <>, {format(dict.footer.legal, { bin: COMPANY.bin })}</>}. {dict.footer.rights}
        </p>
      </div>
    </footer>
  );
}
