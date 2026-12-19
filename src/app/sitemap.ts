import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/marketing/config";
import { GUIDES } from "@/lib/marketing/guides";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["/", "/guides", "/privacy"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...GUIDES.map((g) => ({ url: `${SITE_URL}/guides/${g.slug}`, lastModified: g.updated })),
  ];
}
