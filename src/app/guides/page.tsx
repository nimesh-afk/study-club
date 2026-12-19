import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPage } from "@/components/landing/public-page";
import { PUBLIC_PAGES_OPEN, SITE_URL } from "@/lib/marketing/config";
import { GUIDES } from "@/lib/marketing/guides";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Guides for parents · Study Club",
  description: "Short, practical guides for parents of students in Years 10 to 12.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  if (!PUBLIC_PAGES_OPEN) notFound();
  return (
    <PublicPage>
      <h1 className="text-4xl leading-tight font-semibold">Guides for parents</h1>
      <p className="mt-3 text-lg">Short and practical, for parents of students in Years 10 to 12.</p>
      <ul className="mt-8">
        {GUIDES.map((g) => (
          <li key={g.slug} className="border-t border-[#b9cbe6] py-6">
            <Link
              href={`/guides/${g.slug}`}
              className="text-xl font-semibold text-[#1d3c9e] underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e]"
            >
              {g.title}
            </Link>
            <p className="mt-2">{g.description}</p>
          </li>
        ))}
      </ul>
    </PublicPage>
  );
}
