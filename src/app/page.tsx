import type { Metadata } from "next";
import { Bitter } from "next/font/google";
import { redirect } from "next/navigation";
import { Landing } from "@/components/landing/landing";
import { getCurrentProfile, homeFor } from "@/lib/auth";
import { SITE_URL } from "@/lib/marketing/config";
import { visitorVariant } from "@/lib/marketing/service";

const bitter = Bitter({ subsets: ["latin"], weight: ["600"] });

const title = "Study Club: VCE® practice, with a real person checking in";
const description =
  "Daily practice for Year 12 Biology, Chemistry, Psychology, General Maths and Methods. Parents can join the waitlist for weekly check-ins with a mentor.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", siteName: "Study Club", locale: "en_AU", type: "website" },
};

export default async function Home() {
  // Logged-in people go straight to their own area.
  const { userId, profile } = await getCurrentProfile();
  if (profile) redirect(homeFor(profile.role));
  if (userId) redirect("/account-not-ready");
  return <Landing variant={await visitorVariant()} display={bitter.className} />;
}
