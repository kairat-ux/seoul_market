export interface ProductMeta {
  title: string | null;
  imageUrl: string | null;
  priceKrw: number | null;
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

function parseKrw(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const digits = String(value).replace(/[,\s₩원]/g, "");
  if (!/^\d+(\.0+)?$/.test(digits)) return null;
  const amount = Math.round(Number(digits));
  return amount > 0 ? amount : null;
}

function isKrw(currency: unknown): boolean {
  return currency === undefined || currency === null || String(currency).toUpperCase() === "KRW";
}

interface JsonLdOffer {
  price?: unknown;
  lowPrice?: unknown;
  priceCurrency?: unknown;
}

function offerPrice(node: unknown): number | null {
  if (!node || typeof node !== "object") return null;
  const record = node as Record<string, unknown>;
  const offers = Array.isArray(record.offers) ? record.offers : [record.offers];
  for (const offer of offers as JsonLdOffer[]) {
    if (!offer || !isKrw(offer.priceCurrency)) continue;
    const price = parseKrw(offer.price ?? offer.lowPrice);
    if (price) return price;
  }
  const graph = record["@graph"];
  if (Array.isArray(graph)) {
    for (const child of graph) {
      const price = offerPrice(child);
      if (price) return price;
    }
  }
  return null;
}

function jsonLdPrice(html: string): number | null {
  const scripts = html.matchAll(
    /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const [, body] of scripts) {
    try {
      const data: unknown = JSON.parse(body);
      const nodes = Array.isArray(data) ? data : [data];
      for (const node of nodes) {
        const price = offerPrice(node);
        if (price) return price;
      }
    } catch {
      // Malformed JSON-LD is common on shop pages; skip it and try the next block.
    }
  }
  return null;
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

/** Extracts what a shop page tells link previews about a product: name, picture, KRW price. */
export function parseProductMeta(html: string, pageUrl: string): ProductMeta {
  const title =
    clean(metaContent(html, "og:title")) ??
    clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]);

  const imageUrl = absoluteHttpUrl(
    metaContent(html, "og:image") ?? metaContent(html, "twitter:image"),
    pageUrl,
  );

  const metaCurrency = metaContent(html, "product:price:currency") ?? metaContent(html, "og:price:currency");
  const metaPrice = isKrw(metaCurrency)
    ? parseKrw(metaContent(html, "product:price:amount") ?? metaContent(html, "og:price:amount"))
    : null;

  return { title, imageUrl, priceKrw: metaPrice ?? jsonLdPrice(html) };
}
