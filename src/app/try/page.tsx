import type { Metadata } from "next";
import { Bitter } from "next/font/google";
import { notFound } from "next/navigation";
import { StudentPage } from "@/components/landing/student-page";
import { PUBLIC_PAGES_OPEN, SITE_URL } from "@/lib/marketing/config";

const bitter = Bitter({ subsets: ["latin"], weight: ["600"] });
const title = "Study Club: try three questions";
const description = "Practice for Year 12 that remembers what you don't. No sign-up.";

// Not for search engines: students hear about it from each other (docs/MARKETING.md, rule 5).
export const metadata: Metadata = PUBLIC_PAGES_OPEN
  ? {
      metadataBase: new URL(SITE_URL),
      title,
      description,
      robots: { index: false },
      openGraph: { title, description, url: "/try", siteName: "Study Club", locale: "en_AU", type: "website" },
    }
  : {};

export default function TryPage() {
  if (!PUBLIC_PAGES_OPEN) notFound();
  return <StudentPage display={bitter.className} />;
}
