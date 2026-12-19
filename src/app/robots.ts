import type { MetadataRoute } from "next";
import { PUBLIC_PAGES_OPEN, SITE_URL } from "@/lib/marketing/config";

// Search engines: the public pages only. (Everything else needs a log-in anyway.)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/mentor", "/parent", "/student", "/feedback", "/waitlist/"] },
    ...(PUBLIC_PAGES_OPEN && { sitemap: `${SITE_URL}/sitemap.xml` }),
  };
}
