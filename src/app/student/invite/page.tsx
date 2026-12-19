import type { Metadata } from "next";
import Link from "next/link";
import { InviteShare } from "@/components/invite-share";
import { SignedInShell } from "@/components/signed-in-shell";
import { requireRole } from "@/lib/auth";
import { inviteCodeFor } from "@/lib/invites/service";

export const metadata: Metadata = { title: "Invite a friend · Study Club" };

export default async function InvitePage() {
  const profile = await requireRole(["student"]);
  const code = await inviteCodeFor(profile.id);
  return (
    <SignedInShell profile={profile}>
      <Link href="/student" className="inline-flex min-h-11 items-center text-sm text-zinc-600">
        ← Home
      </Link>
      <h1 className="mt-1 text-2xl font-semibold">Invite a friend</h1>
      <p className="mt-2 max-w-xl text-zinc-600">
        It works best with someone doing the same subjects. Send them your link, and they ask to join.
      </p>
      {code ? <InviteShare path={`/join/${code}`} /> : <p className="mt-4">Your link isn&apos;t ready. Please try again in a minute.</p>}
      <ul className="mt-6 flex max-w-xl list-disc flex-col gap-2 pl-5">
        <li>The person who runs Study Club says yes to each person, so it can take a day or two.</li>
        <li>They need to be 16 or over. If they&apos;re younger, a parent has to agree first.</li>
        <li>They won&apos;t see your progress, and you won&apos;t see theirs.</li>
        <li>Only send it to people you know. Don&apos;t post it publicly.</li>
      </ul>
    </SignedInShell>
  );
}
