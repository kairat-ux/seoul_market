import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { ProductFetchError, fetchProductMeta } from "@/lib/product-fetch";
import type { ProductMeta } from "@/lib/product-meta";
import { createRateLimiter } from "@/lib/rate-limit";
import { getSession } from "@/lib/session";

const PREVIEWS_PER_WINDOW = 20;
const PREVIEW_WINDOW_MS = 60 * 1000;
const previewLimiter = createRateLimiter(PREVIEWS_PER_WINDOW, PREVIEW_WINDOW_MS);

const bodySchema = z.object({ url: z.string().min(1).max(2000) });

type PreviewError = "too_many" | "invalid_url" | "blocked" | "unavailable";

interface PreviewResponse {
  success: boolean;
  data: ProductMeta | null;
  error: PreviewError | null;
}

function reply(status: number, body: PreviewResponse): NextResponse<PreviewResponse> {
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
}

function clientKey(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/** Reads a shop page's title, image and KRW price for the checkout form. Open to guests, rate limited. */
export async function POST(request: NextRequest): Promise<NextResponse<PreviewResponse>> {
  const session = await getSession();
  if (!previewLimiter.take(session?.userId ?? clientKey(request))) {
    return reply(429, { success: false, data: null, error: "too_many" });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply(400, { success: false, data: null, error: "invalid_url" });

  try {
    const data = await fetchProductMeta(parsed.data.url);
    return reply(200, { success: true, data, error: null });
  } catch (error: unknown) {
    if (error instanceof ProductFetchError) {
      return reply(error.reason === "unavailable" ? 502 : 400, { success: false, data: null, error: error.reason });
    }
    console.error("product-preview failed", { url: parsed.data.url, error });
    return reply(502, { success: false, data: null, error: "unavailable" });
  }
}
