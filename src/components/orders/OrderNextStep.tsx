import QRCode from "qrcode";
import { COMPANY } from "@/content/company";
import { format, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { estimateArrival } from "@/lib/eta";
import { formatDate, formatKzt, formatPhone, whatsappLink } from "@/lib/format";
import type { OrderWithDetails } from "@/lib/orders-repo";
import { statusStep } from "@/lib/order-status";
import { ClockIcon, PinIcon, WhatsAppIcon } from "../icons";

interface OrderNextStepProps {
  order: OrderWithDetails;
  dict: Dictionary;
  locale: Locale;
}

const QR_SIZE = 168;

function arrivalText(order: OrderWithDetails, dict: Dictionary): string | null {
  if (order.status === "cancelled" || order.status === "arrived" || order.status === "delivered") return null;
  const purchased = order.events.find((event) => event.status === "purchased");
  if (!purchased && statusStep(order.status) < statusStep("purchased")) return dict.account.etaBeforePurchase;
  const window = estimateArrival(purchased?.createdAt ?? order.updatedAt);
  return format(dict.account.eta, { from: formatDate(window.from), to: formatDate(window.to) });
}

async function PaymentCard({ order, dict }: Omit<OrderNextStepProps, "locale">) {
  const qr = order.paymentUrl
    ? await QRCode.toString(order.paymentUrl, { type: "svg", margin: 1, width: QR_SIZE })
    : null;

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-muted">{dict.account.payAmount}</span>
        <span className="font-display text-2xl font-semibold tabular-nums">{formatKzt(order.payNowKzt)}</span>
      </div>
      {order.paymentUrl ? (
        <>
          <a href={order.paymentUrl} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#f14635] text-white hover:bg-[#d93a2b]">
            {dict.account.payButton}
          </a>
          {qr && (
            <div className="hidden items-center gap-4 rounded-2xl bg-paper p-4 sm:flex">
              <div className="size-[168px] shrink-0 rounded-xl bg-white p-1" dangerouslySetInnerHTML={{ __html: qr }} />
              <p className="text-sm text-muted">{dict.account.payQr}</p>
            </div>
          )}
        </>
      ) : (
        <p className="rounded-2xl bg-paper p-4 text-sm">{format(dict.account.payNoLink, { phone: formatPhone(order.contactPhone) })}</p>
      )}
      <p className="text-xs text-muted">{dict.account.payAfter}</p>
    </div>
  );
}

function PickupCard({ order, dict, locale }: OrderNextStepProps) {
  const address = COMPANY.pickupAddress[locale];
  return (
    <div className="space-y-3 text-sm">
      {order.shippingKzt !== null && (
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-muted">{dict.account.pickupPay}</span>
          <span className="font-display text-2xl font-semibold tabular-nums">{formatKzt(order.shippingKzt)}</span>
        </div>
      )}
      {address && (
        <p className="flex gap-2">
          <PinIcon width={18} height={18} className="mt-0.5 shrink-0 text-brand" />
          <span><span className="text-muted">{dict.account.pickupAddress}:</span> {address}</span>
        </p>
      )}
      <p className="flex gap-2">
        <ClockIcon width={18} height={18} className="mt-0.5 shrink-0 text-brand" />
        <span><span className="text-muted">{dict.account.pickupHours}:</span> {COMPANY.hours[locale]}</span>
      </p>
      <p className="text-muted">{dict.account.pickupCourier}</p>
    </div>
  );
}

/** The one thing the customer should know or do now, shown above the order details. */
export async function OrderNextStep({ order, dict, locale }: OrderNextStepProps) {
  const isPayment = order.status === "awaiting_payment";
  const isPickup = order.status === "arrived";
  const title = isPayment ? dict.account.payTitle : isPickup ? dict.account.pickupTitle : dict.account.nextTitle;
  const text = format(dict.account.next[order.status], {
    minutes: COMPANY.replyWithinMinutes,
    hours: COMPANY.hours[locale],
  });
  const eta = arrivalText(order, dict);
  const tone = isPayment ? "border-accent/40 bg-accent-soft/40" : isPickup ? "border-ok/40 bg-ok-soft/50" : "border-brand/25 bg-brand-soft/50";

  return (
    <section className={`rounded-3xl border p-5 sm:p-6 ${tone}`} aria-live="polite">
      <h2 className="text-lg font-bold">{title}</h2>
      {text && <p className="mt-2 text-sm">{text}</p>}
      {eta && <p className="mt-2 text-sm font-medium">{eta}</p>}
      <div className={isPayment || isPickup ? "mt-4" : ""}>
        {isPayment && <PaymentCard order={order} dict={dict} />}
        {isPickup && <PickupCard order={order} dict={dict} locale={locale} />}
      </div>
      <a
        href={whatsappLink(`Seoul Market, заказ №${order.id}`)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#178a45] hover:underline"
      >
        <WhatsAppIcon width={16} height={16} />
        {dict.account.askWhatsapp}
      </a>
    </section>
  );
}
