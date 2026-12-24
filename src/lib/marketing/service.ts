// Server-only jobs for the landing page (docs/MARKETING.md). Logged-out visitors
// can't touch the database, so these use the admin client after checking every value.
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { HEADLINE_TEST, MAX_SIGNUPS_PER_DAY, CONSENT_VERSION, type MarketingEvent, type Source } from "./config";
import { pickVariant, signupCutoff, type WaitlistEntry } from "./rules";

// Which wording this visitor sees. Made from their connection and browser each
// time, then thrown away: nothing about them is stored.
export async function visitorVariant() {
  const h = await headers();
  const seed = `${HEADLINE_TEST.id}|${h.get("x-forwarded-for") ?? ""}|${h.get("user-agent") ?? ""}`;
  return pickVariant(HEADLINE_TEST.variants, createHash("sha256").update(seed).digest().readUInt32BE(0));
}

// Never stops the page working if it fails.
export async function countEvent(page: string, variant: string, source: Source, event: MarketingEvent) {
  const { error } = await createAdminClient().rpc("count_marketing_event", {
    p_page: page,
    p_variant: variant,
    p_source: source,
    p_event: event,
  });
  if (error) console.error("marketing count failed", error.code);
}

// Adds a parent to the Mentor waitlist. Someone already on it gets the same
// answer, so nobody can use the form to find out who has joined.
export async function joinWaitlist(entry: WaitlistEntry, from: { variant: string; source: Source; firstPage: string }): Promise<boolean> {
  const admin = createAdminClient();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await admin
    .from("mentor_waitlist")
    .select("id", { count: "exact", head: true })
    .gte("created_at", dayAgo);
  if (countError || (count ?? 0) >= MAX_SIGNUPS_PER_DAY) return false;

  const { error } = await admin.from("mentor_waitlist").upsert(
    {
      ...entry,
      variant: from.variant,
      source: from.source,
      first_page: from.firstPage,
      consent_text: CONSENT_VERSION,
    },
    { onConflict: "email", ignoreDuplicates: true },
  );
  // Log only that it failed, never the email (CLAUDE.md 6.1).
  if (error) console.error("waitlist sign-up failed", error.code);
  return !error;
}

export async function leaveWaitlist(email: string): Promise<boolean> {
  const { error } = await createAdminClient().from("mentor_waitlist").delete().eq("email", email);
  if (error) console.error("waitlist removal failed", error.code);
  return !error;
}

// Sign-ups aren't kept for ever: the privacy page promises it. Runs every day by itself
// (/api/clean-up, timed in vercel.json) and when an admin opens the marketing page.
export async function deleteOldSignups(): Promise<boolean> {
  const { error } = await createAdminClient()
    .from("mentor_waitlist")
    .delete()
    .lt("created_at", signupCutoff(new Date()).toISOString());
  if (error) console.error("waitlist clean-up failed", error.code);
  return !error;
}
