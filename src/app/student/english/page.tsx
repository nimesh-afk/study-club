import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { SignedInShell } from "@/components/signed-in-shell";
import { ENGLISH_OPEN } from "@/lib/english/rules";
import { TEXTS } from "@/lib/english/texts";
import { TIER_RULES } from "@/lib/tiers";
import { BackLink } from "@/components/back-link";

// English 3/4 argument analysis practice (roadmap job C): the persuasive texts to write about.
// Premium only; switched off until Nimesh says yes.
export default async function EnglishPage() {
  const profile = await requireRole(["student"]);
  if (!ENGLISH_OPEN) notFound();
  if (!TIER_RULES[profile.tier].aiReview) redirect("/student");
  const texts = TEXTS.filter((t) => t.status === "approved");
  return (
    <SignedInShell profile={profile}>
      <BackLink href="/student">Home</BackLink>
      <h1 className="text-2xl font-semibold">Argument analysis</h1>
      <p className="mt-1 text-zinc-600">Read a piece, write your analysis, and get feedback from the AI on how to improve it.</p>
      <ul className="mt-6 flex flex-col gap-3">
        {texts.map((t) => (
          <li key={t.id}>
            <Link href={`/student/english/${t.id}`} className="block rounded-xl border border-zinc-200 p-4 hover:bg-zinc-50">
              <span className="font-semibold">{t.title}</span>
              <span className="block text-sm text-zinc-600">{t.form}</span>
            </Link>
          </li>
        ))}
      </ul>
    </SignedInShell>
  );
}
