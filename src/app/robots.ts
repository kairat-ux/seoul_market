import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/ru/account", "/kz/account", "/ru/order", "/kz/order", "/ru/login", "/kz/login"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
