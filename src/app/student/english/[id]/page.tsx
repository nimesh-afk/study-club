import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { SignedInShell } from "@/components/signed-in-shell";
import { CRITERIA, ENGLISH_OPEN } from "@/lib/english/rules";
import { findText } from "@/lib/english/texts";
import { TIER_RULES } from "@/lib/tiers";
import { WritingBox } from "./writing-box";
import { PersuasiveTextView } from "@/components/persuasive-text";

// One persuasive text, a box to write an analysis, and AI feedback (Premium).
export default async function EnglishTextPage({ params }: PageProps<"/student/english/[id]">) {
  const profile = await requireRole(["student"]);
  if (!ENGLISH_OPEN) notFound();
  if (!TIER_RULES[profile.tier].aiReview) redirect("/student");
  const { id } = await params;
  const text = findText(id);
  if (!text || text.status !== "approved") notFound();
  return (
    <SignedInShell profile={profile}>
      <PersuasiveTextView text={text} />
      <WritingBox textId={text.id} criteria={CRITERIA.map(({ key, title }) => ({ key, title }))} />
    </SignedInShell>
  );
}
