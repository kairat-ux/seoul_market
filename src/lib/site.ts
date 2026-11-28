const FALLBACK_SITE_URL = "http://localhost:3000";

/** Public origin without a trailing slash, from NEXT_PUBLIC_SITE_URL. */
export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || FALLBACK_SITE_URL).replace(/\/$/, "");
}
