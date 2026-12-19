import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/marketing/config";

// Search engines: the public pages only. (Everything else needs a log-in anyway.)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/mentor", "/parent", "/student", "/feedback", "/waitlist/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
