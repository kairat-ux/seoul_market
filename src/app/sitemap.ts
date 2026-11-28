import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";
import { getSiteUrl } from "@/lib/site";
import { STORES } from "@/lib/stores";

const PUBLIC_PATHS = ["", "/brands", "/privacy", "/offer"];

export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSiteUrl();
  const paths = [...PUBLIC_PATHS, ...STORES.map((store) => `/stores/${store.slug}`)];
  return paths.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${site}/${locale}${path}`,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : path.startsWith("/stores") ? 0.7 : 0.4,
      alternates: { languages: { ru: `${site}/ru${path}`, kk: `${site}/kz${path}` } },
    })),
  );
}
