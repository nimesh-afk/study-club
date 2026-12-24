import type { Metadata } from "next";
import { Bitter } from "next/font/google";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Landing } from "@/components/landing/landing";
import { getCurrentProfile, homeFor } from "@/lib/auth";
import { PUBLIC_PAGES_OPEN, SITE_URL } from "@/lib/marketing/config";
import { visitorVariant } from "@/lib/marketing/service";

const bitter = Bitter({ subsets: ["latin"], weight: ["600"] });

const title = "Study Club: VCE® practice, with a real person checking in";
const description =
  "Daily practice for Year 12 Biology, Chemistry, Physics, Psychology, General Maths, Methods and Specialist Maths. Parents can join the waitlist for weekly check-ins with a mentor.";

const openMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", siteName: "Study Club", locale: "en_AU", type: "website" },
};
export const metadata: Metadata = PUBLIC_PAGES_OPEN ? openMetadata : {};

export default async function Home() {
  // Logged-in people go straight to their own area.
  const { userId, profile } = await getCurrentProfile();
  if (profile) redirect(homeFor(profile.role));
  if (userId) redirect("/account-not-ready");
  if (PUBLIC_PAGES_OPEN) return <Landing variant={await visitorVariant()} display={bitter.className} />;

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Study Club</h1>
      <p className="mt-4 max-w-md text-lg text-zinc-600">Adaptive VCE study for our family club. Members only.</p>
      <Link href="/login" className="mt-8 rounded-lg bg-zinc-900 px-6 py-3 font-medium text-white">
        Log in
      </Link>
    </main>
  );
}
