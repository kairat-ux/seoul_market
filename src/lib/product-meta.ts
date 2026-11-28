export interface ProductMeta {
  title: string | null;
  imageUrl: string | null;
  priceKrw: number | null;
  /** Set only when the page shows dollars and no won price (e.g. Musinsa Global). */
  priceUsd: number | null;
}

const MAX_TITLE_LENGTH = 300;
const HTML_ENTITIES: Readonly<Record<string, string>> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
  "&nbsp;": " ",
};

function decodeEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39|#x27|nbsp);/g, (entity) => HTML_ENTITIES[entity] ?? entity);
}

function clean(text: string | null | undefined): string | null {
  if (!text) return null;
  const value = decodeEntities(text).replace(/\s+/g, " ").trim();
  return value ? value.slice(0, MAX_TITLE_LENGTH) : null;
}

/** Finds <meta property|name="key" content="..."> regardless of attribute order. */
function metaContent(html: string, key: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const name = /\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (name?.toLowerCase() !== key) continue;
    const content = /\bcontent\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1];
    if (content !== undefined) return content;
  }
  return null;
}

type PriceCurrency = "KRW" | "USD";

interface FoundPrice {
  amount: number;
  currency: PriceCurrency;
}

/** Won are whole; dollars may have cents. Missing currency means won: these are Korean shops. */
function readCurrency(value: unknown): PriceCurrency | null {
  if (value === undefined || value === null || value === "") return "KRW";
  const code = String(value).trim().toUpperCase();
  return code === "KRW" || code === "USD" ? code : null;
}

function parseAmount(value: unknown, currency: PriceCurrency): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).replace(/[,\s₩원$]/g, "");
  const pattern = currency === "KRW" ? /^\d+(\.0+)?$/ : /^\d+(\.\d{1,2})?$/;
  if (!pattern.test(text)) return null;
  const amount = currency === "KRW" ? Math.round(Number(text)) : Number(text);
  return amount > 0 ? amount : null;
}

function readPrice(amount: unknown, currencyValue: unknown): FoundPrice | null {
  const currency = readCurrency(currencyValue);
  if (!currency) return null;
  const parsed = parseAmount(amount, currency);
  return parsed ? { amount: parsed, currency } : null;
}

interface JsonLdOffer {
  price?: unknown;
  lowPrice?: unknown;
  priceCurrency?: unknown;
}

function offerPrices(node: unknown): FoundPrice[] {
  if (!node || typeof node !== "object") return [];
  const record = node as Record<string, unknown>;
  const offers = (Array.isArray(record.offers) ? record.offers : [record.offers]) as (JsonLdOffer | undefined)[];
  const own = offers.flatMap((offer) => {
    const price = offer ? readPrice(offer.price ?? offer.lowPrice, offer.priceCurrency) : null;
    return price ? [price] : [];
  });
  const graph = record["@graph"];
  return Array.isArray(graph) ? [...own, ...graph.flatMap(offerPrices)] : own;
}

function jsonLdPrices(html: string): FoundPrice[] {
  const scripts = html.matchAll(
    /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  return [...scripts].flatMap(([, body]) => {
    try {
      const data: unknown = JSON.parse(body);
      return (Array.isArray(data) ? data : [data]).flatMap(offerPrices);
    } catch {
      return []; // Malformed JSON-LD is common on shop pages; skip it and try the next block.
    }
  });
}

function metaPrice(html: string): FoundPrice | null {
  const currency = metaContent(html, "product:price:currency") ?? metaContent(html, "og:price:currency");
  return readPrice(metaContent(html, "product:price:amount") ?? metaContent(html, "og:price:amount"), currency);
}

function absoluteHttpUrl(value: string | null, base: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(decodeEntities(value.trim()), base);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Extracts what a shop page tells link previews about a product: name, picture, price in ₩ (or $). */
export function parseProductMeta(html: string, pageUrl: string): ProductMeta {
  const title =
    clean(metaContent(html, "og:title")) ??
    clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]);

  const imageUrl = absoluteHttpUrl(
    metaContent(html, "og:image") ?? metaContent(html, "twitter:image"),
    pageUrl,
  );

  const prices = [metaPrice(html), ...jsonLdPrices(html)].filter((price): price is FoundPrice => price !== null);
  const krw = prices.find((price) => price.currency === "KRW");
  const usd = prices.find((price) => price.currency === "USD");

  return { title, imageUrl, priceKrw: krw?.amount ?? null, priceUsd: krw ? null : (usd?.amount ?? null) };
}
