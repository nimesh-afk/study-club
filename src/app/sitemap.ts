import type { MetadataRoute } from "next";
import { PUBLIC_PAGES_OPEN, SITE_URL } from "@/lib/marketing/config";
import { GUIDES } from "@/lib/marketing/guides";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!PUBLIC_PAGES_OPEN) return [];
  return [
    ...["/", "/guides", "/help", "/privacy", "/refunds", "/terms"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...GUIDES.map((g) => ({ url: `${SITE_URL}/guides/${g.slug}`, lastModified: g.updated })),
  ];
}
