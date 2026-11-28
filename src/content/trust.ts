/**
 * Social proof. Only real data belongs here: the site shows these blocks only when they are filled
 * in. Put photos in /public/trust/ and reference them as "/trust/file.jpg".
 */
export interface Review {
  name: string;
  city: string;
  /** What they ordered, e.g. "Кроссовки New Balance 530" */
  item: string;
  text: string;
  /** ISO date, e.g. "2026-11-20" */
  date: string;
  photo?: string;
}

export interface Photo {
  src: string;
  alt: string;
}

export interface TrustContent {
  /** Orders delivered so far; null hides the number. */
  deliveredOrders: number | null;
  /** Year the service started; null hides it. */
  sinceYear: number | null;
  reviews: readonly Review[];
  /** Warehouse in Seoul, pickup point, packed parcels. */
  photos: readonly Photo[];
}

export const TRUST: TrustContent = {
  deliveredOrders: null,
  sinceYear: null,
  reviews: [],
  photos: [],
};

export function hasTrustContent(content: TrustContent): boolean {
  return (
    content.deliveredOrders !== null ||
    content.sinceYear !== null ||
    content.reviews.length > 0 ||
    content.photos.length > 0
  );
}
