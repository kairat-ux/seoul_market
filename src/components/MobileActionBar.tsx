"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { WhatsAppIcon } from "./icons";

interface MobileActionBarProps {
  locale: Locale;
  orderLabel: string;
  whatsappHref: string;
}

/** Pages that already have their own primary action at the bottom. */
const HIDDEN_ON = ["/order", "/login", "/account/orders/"];

/** Phone-only sticky bar: the main action is always one thumb away and nothing covers content. */
export function MobileActionBar({ locale, orderLabel, whatsappHref }: MobileActionBarProps) {
  const pathname = usePathname();
  if (HIDDEN_ON.some((path) => pathname.startsWith(`/${locale}${path}`))) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
      <div className="flex gap-2">
        <Link href={`/${locale}/order`} className="btn-primary flex-1">
          {orderLabel}
        </Link>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-[#1fa855] text-white"
        >
          <WhatsAppIcon width={24} height={24} />
        </a>
      </div>
    </div>
  );
}
