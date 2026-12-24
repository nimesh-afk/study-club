// Server-only jobs for inviting friends. Uses the admin client after checking every
// value, because the friend isn't logged in (CLAUDE.md 6.2).
import { randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_REQUESTS_PER_DAY, MAX_WAITING_PER_STUDENT, REQUEST_DAYS, codeFrom, isCode, type JoinRequest } from "./rules";

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

// This student's own code, made the first time they ask for it. Call after requireRole.
export async function inviteCodeFor(studentId: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data: saved } = await admin.from("invite_links").select("code").eq("student_id", studentId).maybeSingle();
  if (saved) return saved.code;
  const { data: made } = await admin
    .from("invite_links")
    .upsert({ student_id: studentId, code: codeFrom(randomBytes(12)) }, { onConflict: "student_id", ignoreDuplicates: true })
    .select("code")
    .maybeSingle();
  if (made) return made.code;
  // Another tab made it first. This must not be the same query as above: Next.js gives a repeated
  // read in one page load the first answer again, so it would still say there's no link.
  const { data: other } = await admin.from("invite_links").select("code, created_at").eq("student_id", studentId).maybeSingle();
  return other?.code ?? null;
}

export async function studentBehind(code: string): Promise<string | null> {
  if (!isCode(code)) return null;
  const { data } = await createAdminClient().from("invite_links").select("student_id").eq("code", code).maybeSingle();
  return data?.student_id ?? null;
}

// Puts a friend on the waiting list. Someone already waiting gets the same answer,
// so nobody can use the form to find out who has asked.
export async function askToJoin(invitedBy: string, request: JoinRequest): Promise<"saved" | "full" | "failed"> {
  await deleteOldRequests();
  const admin = createAdminClient();
  const [mine, today] = await Promise.all([
    admin.from("join_requests").select("id", { count: "exact", head: true }).eq("invited_by", invitedBy),
    admin.from("join_requests").select("id", { count: "exact", head: true }).gte("created_at", daysAgo(1)),
  ]);
  if (mine.error || today.error) return "failed";
  if ((mine.count ?? 0) >= MAX_WAITING_PER_STUDENT || (today.count ?? 0) >= MAX_REQUESTS_PER_DAY) return "full";
  const { error } = await admin
    .from("join_requests")
    .upsert({ ...request, invited_by: invitedBy }, { onConflict: "email", ignoreDuplicates: true });
  // Log only that it failed, never who (CLAUDE.md 6.1).
  if (error) console.error("join request failed", error.code);
  return error ? "failed" : "saved";
}

// Nobody answered in time. Runs every day by itself (/api/clean-up), when a friend asks
// to join, and when an admin opens the People page.
export async function deleteOldRequests(): Promise<boolean> {
  const { error } = await createAdminClient().from("join_requests").delete().lt("created_at", daysAgo(REQUEST_DAYS));
  if (error) console.error("join requests clean-up failed", error.code);
  return !error;
}
