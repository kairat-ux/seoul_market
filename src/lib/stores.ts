export const STORE_CATEGORIES = [
  "beauty",
  "fashion",
  "shoes",
  "electronics",
  "health",
  "marketplace",
] as const;

export type StoreCategory = (typeof STORE_CATEGORIES)[number];

export interface Store {
  /** URL segment for the store page: /ru/stores/{slug} */
  slug: string;
  name: string;
  category: StoreCategory;
  url: string;
  featured: boolean;
  /** Optional logo in /public/stores/, e.g. "/stores/oliveyoung.svg". Use only with the brand's permission. */
  logo?: string;
  /**
   * What a pasted product link fills in on the live site, checked on real product pages (29.11.2026)
   * through the deployed /api/product-preview: "full" = name, photo and price; "manual" = the shop
   * blocks automated reading (KREAM blocks Vercel's servers but not local ones), the customer types
   * them. Unset = not checked yet. Shops change their sites, so re-check from time to time.
   */
  autofill?: "full" | "manual";
}

/** Popular Korean online stores. Links point to each store's own site. */
export const STORES: readonly Store[] = [
  { slug: "oliveyoung", name: "Olive Young", category: "beauty", url: "https://www.oliveyoung.co.kr", featured: true, autofill: "manual" },
  { slug: "musinsa", name: "Musinsa", category: "fashion", url: "https://www.musinsa.com", featured: true, autofill: "manual" },
  { slug: "gentle-monster", name: "Gentle Monster", category: "fashion", url: "https://www.gentlemonster.com/kr", featured: true },
  { slug: "kream", name: "KREAM", category: "shoes", url: "https://kream.co.kr", featured: true, autofill: "manual" },
  { slug: "nike", name: "Nike Korea", category: "shoes", url: "https://www.nike.com/kr", featured: true },
  { slug: "29cm", name: "29CM", category: "fashion", url: "https://www.29cm.co.kr", featured: true, autofill: "full" },
  { slug: "cosrx", name: "COSRX", category: "beauty", url: "https://www.cosrx.com", featured: true },
  { slug: "coupang", name: "Coupang", category: "marketplace", url: "https://www.coupang.com", featured: true, autofill: "manual" },
  { slug: "w-concept", name: "W Concept", category: "fashion", url: "https://www.wconcept.co.kr", featured: false },
  { slug: "uniqlo", name: "Uniqlo Korea", category: "fashion", url: "https://www.uniqlo.com/kr", featured: false, autofill: "manual" },
  { slug: "innisfree", name: "Innisfree", category: "beauty", url: "https://www.innisfree.com/kr/ko", featured: false },
  { slug: "new-balance", name: "New Balance Korea", category: "shoes", url: "https://www.nbkorea.com", featured: false },
  { slug: "samsung", name: "Samsung", category: "electronics", url: "https://www.samsung.com/sec", featured: false },
  { slug: "dyson", name: "Dyson Korea", category: "electronics", url: "https://www.dyson.co.kr", featured: false, autofill: "manual" },
  { slug: "jung-kwan-jang", name: "Jung Kwan Jang", category: "health", url: "https://www.kgcshop.co.kr", featured: false },
  { slug: "gmarket", name: "Gmarket", category: "marketplace", url: "https://www.gmarket.co.kr", featured: false, autofill: "manual" },
  { slug: "11st", name: "11st", category: "marketplace", url: "https://www.11st.co.kr", featured: false },
];

export function isStoreCategory(value: unknown): value is StoreCategory {
  return typeof value === "string" && (STORE_CATEGORIES as readonly string[]).includes(value);
}

export function findStore(slug: string): Store | null {
  return STORES.find((store) => store.slug === slug) ?? null;
}
