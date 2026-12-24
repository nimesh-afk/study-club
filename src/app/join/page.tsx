import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile, homeFor } from "@/lib/auth";
import { joinMetadata, JoinPage } from "./join-page";

export const metadata: Metadata = joinMetadata;

// Joining without a friend's link.
export default async function OpenJoinPage() {
  const { profile } = await getCurrentProfile();
  if (profile) redirect(homeFor(profile.role));
  return <JoinPage code={null} />;
}
