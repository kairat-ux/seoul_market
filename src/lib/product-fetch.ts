import "server-only";
import { lookup } from "node:dns/promises";
import { parseProductMeta, type ProductMeta } from "./product-meta";
import { isPrivateAddress, parsePublicUrl } from "./url-guard";

const FETCH_TIMEOUT_MS = 8000;
const MAX_HTML_BYTES = 1_500_000;
const MAX_REDIRECTS = 3;
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";

export class ProductFetchError extends Error {
  constructor(public readonly reason: "invalid_url" | "blocked" | "unavailable") {
    super(reason);
  }
}

async function assertPublicHost(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await lookup(host, { all: true }).catch(() => {
    throw new ProductFetchError("unavailable");
  });
  if (addresses.length === 0 || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new ProductFetchError("blocked");
  }
}

async function readLimited(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let received = 0;
  while (received < MAX_HTML_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
  }
  await reader.cancel().catch(() => undefined);
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_HTML_BYTES));
}

/**
 * Fetches a shop page and reads its preview metadata. Redirects are followed by hand so each hop
 * is re-checked against private networks (SSRF guard).
 */
export async function fetchProductMeta(rawUrl: string): Promise<ProductMeta> {
  let url = parsePublicUrl(rawUrl);
  if (!url) throw new ProductFetchError("invalid_url");

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    await assertPublicHost(url);
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { "user-agent": USER_AGENT, accept: "text/html", "accept-language": "ko,en;q=0.8" },
    }).catch(() => {
      throw new ProductFetchError("unavailable");
    });

    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      const next = parsePublicUrl(new URL(location, url).toString());
      if (!next) throw new ProductFetchError("blocked");
      url = next;
      continue;
    }
    if (!response.ok) throw new ProductFetchError("unavailable");
    return parseProductMeta(await readLimited(response), url.toString());
  }
  throw new ProductFetchError("unavailable");
}
