import { NextResponse } from "next/server";
import { deleteOldExplanationText } from "@/lib/explain/service";
import { deleteOldRequests } from "@/lib/invites/service";
import { deleteOldSignups } from "@/lib/marketing/service";
import { deleteOldNotesPhotos } from "@/lib/notes/service";
import { createAdminClient } from "@/lib/supabase/admin";

// Runs once a day by itself (vercel.json, about 2 am in Melbourne) and deletes what the privacy
// page says we don't keep: notes photos, explanation text and unanswered join requests after
// 30 days, and waitlist sign-ups after 12 months.
// It's safe without a password: it takes nothing from the request, says nothing about what it
// found, and only ever deletes what is already due. Keep it that way if you add to it.
export async function POST() {
  const admin = createAdminClient();
  // Each one runs even if another fails; a 500 shows up in Vercel's logs.
  const worked = await Promise.all([
    deleteOldNotesPhotos(admin),
    deleteOldExplanationText(admin),
    deleteOldRequests(),
    deleteOldSignups(),
  ]);
  return new NextResponse(null, { status: worked.every(Boolean) ? 204 : 500 });
}
