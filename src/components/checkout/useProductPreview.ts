"use client";

import { useCallback, useState } from "react";
import type { ProductMeta } from "@/lib/product-meta";

type PreviewStatus = "idle" | "loading";

interface PreviewApiResponse {
  success: boolean;
  data: ProductMeta | null;
  error: string | null;
}

/** Calls /api/product-preview; resolves to null when the page could not be read. */
export function useProductPreview() {
  const [status, setStatus] = useState<PreviewStatus>("idle");

  const load = useCallback(async (url: string): Promise<ProductMeta | null> => {
    setStatus("loading");
    try {
      const response = await fetch("/api/product-preview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const body = (await response.json()) as PreviewApiResponse;
      return body.success ? body.data : null;
    } catch {
      return null; // network failure: the user fills the item in by hand
    } finally {
      setStatus("idle");
    }
  }, []);

  return { isLoading: status === "loading", load };
}
