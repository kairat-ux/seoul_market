import { format } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatDate, formatNumber } from "@/lib/format";
import { hasTrustContent, TRUST, type TrustContent } from "@/content/trust";
import { CardIcon, ChatIcon, ShieldIcon, CheckIcon } from "../icons";
import { SectionHeading } from "./SectionHeading";

const GUARANTEE_ICONS = [CardIcon, ShieldIcon, CheckIcon, ChatIcon];

/** Promises the business already makes (see FAQ). Shown right under the hero. */
export function GuaranteesStrip({ dict }: { dict: Dictionary["trust"] }) {
  return (
    <section className="container-page pb-8">
      <ul className="grid gap-3 rounded-3xl border border-line bg-surface p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
        {dict.guarantees.map((item, index) => {
          const Icon = GUARANTEE_ICONS[index % GUARANTEE_ICONS.length];
          return (
            <li key={item.title} className="flex gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ok-soft text-ok">
                <Icon />
              </span>
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="text-sm text-muted">{item.text}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Layout preview for development only; never rendered in production. */
const DEMO: TrustContent = {
  deliveredOrders: 1200,
  sinceYear: 2025,
  reviews: [
    { name: "Имя клиента", city: "Алматы", item: "Что заказали", text: "Здесь будет настоящий отзыв клиента.", date: "2026-11-20" },
    { name: "Имя клиента", city: "Астана", item: "Что заказали", text: "Здесь будет настоящий отзыв клиента.", date: "2026-11-12" },
    { name: "Имя клиента", city: "Шымкент", item: "Что заказали", text: "Здесь будет настоящий отзыв клиента.", date: "2026-11-02" },
  ],
  photos: [],
};

/** Reviews, numbers and photos. Hidden until real content is added to src/content/trust.ts. */
export function TrustSection({ dict }: { dict: Dictionary["trust"] }) {
  const isDemo = !hasTrustContent(TRUST) && process.env.NODE_ENV !== "production";
  const content = isDemo ? DEMO : TRUST;
  if (!hasTrustContent(content)) return null;

  return (
    <section className="container-page py-16">
      {isDemo && <p className="mb-6 rounded-2xl bg-warn-soft p-4 text-sm text-warn">{dict.demo}</p>}
      <div className={isDemo ? "opacity-60" : ""}>
        <SectionHeading title={dict.title} />

        {(content.deliveredOrders !== null || content.sinceYear !== null) && (
          <dl className="mt-8 flex flex-wrap gap-8">
            {content.deliveredOrders !== null && (
              <div>
                <dt className="sr-only">{dict.delivered}</dt>
                <dd className="font-display text-4xl font-semibold text-brand">{formatNumber(content.deliveredOrders)}+</dd>
                <p className="text-sm text-muted">{dict.delivered}</p>
              </div>
            )}
            {content.sinceYear !== null && (
              <div className="self-end text-sm text-muted">{format(dict.since, { year: content.sinceYear })}</div>
            )}
          </dl>
        )}

        {content.reviews.length > 0 && (
          <>
            <h3 className="mt-10 font-semibold">{dict.reviewsTitle}</h3>
            <ul className="mt-4 grid gap-3 md:grid-cols-3">
              {content.reviews.map((review, index) => (
                <li key={`${review.name}-${index}`} className="card flex flex-col p-5">
                  {review.photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={review.photo} alt="" className="mb-4 aspect-[4/3] w-full rounded-2xl object-cover" />
                  )}
                  <p className="flex-1">{review.text}</p>
                  <p className="mt-4 text-sm font-semibold">{review.name}, {review.city}</p>
                  <p className="text-xs text-muted">{review.item} · {formatDate(new Date(review.date))}</p>
                </li>
              ))}
            </ul>
          </>
        )}

        {content.photos.length > 0 && (
          <>
            <h3 className="mt-10 font-semibold">{dict.photosTitle}</h3>
            <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              {content.photos.map((photo) => (
                <li key={photo.src}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.src} alt={photo.alt} className="aspect-square w-full rounded-2xl object-cover" />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
