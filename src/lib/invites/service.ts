// Server-only jobs for joining and inviting friends. Uses the admin client after checking every
// value, because the person joining isn't logged in (CLAUDE.md 6.2).
import { randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { INVITE_REWARDS } from "./rewards";
import { MAX_JOINS_PER_DAY, MAX_JOINS_PER_HOUR, UNFINISHED_DAYS, codeFrom, isCode, subjectsOnJoining, tierOnJoining, type JoinRequest } from "./rules";

type Admin = ReturnType<typeof createAdminClient>;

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

// Starts joining: keeps what they typed, makes a log-in with nothing in it, and emails a code.
// Everyone gets the same answer, so nobody can use the form to find out who's a member: a member
// just gets a normal log-in code, and nothing about their account changes.
export async function startJoining(request: JoinRequest, invitedBy: string | null): Promise<"sent" | "full" | "failed"> {
  await deleteOldRequests();
  const admin = createAdminClient();
  const [hour, day] = await Promise.all([joinedSince(admin, daysAgo(1 / 24)), joinedSince(admin, daysAgo(1))]);
  if (hour === null || day === null) return "failed";
  if (hour >= MAX_JOINS_PER_HOUR || day >= MAX_JOINS_PER_DAY) return "full";

  // Asking again replaces what they typed last time.
  const { error } = await admin
    .from("join_requests")
    .upsert({ ...request, invited_by: invitedBy, agreed_at: new Date().toISOString() }, { onConflict: "email" });
  // Log only that it failed, never who (CLAUDE.md 6.1).
  if (error) {
    console.error("join request failed", error.code);
    return "failed";
  }

  // "Confirmed" only means Supabase will send it a code. The account itself is made in
  // finishJoining, after they type that code.
  const { data: made, error: loginError } = await admin.auth.admin.createUser({ email: request.email, email_confirm: true });
  if (made.user) {
    const { error: idError } = await admin.from("join_requests").update({ user_id: made.user.id }).eq("email", request.email);
    if (idError) {
      await admin.auth.admin.deleteUser(made.user.id);
      return "failed";
    }
  } else if (loginError?.code !== "email_exists") {
    console.error("join log-in failed", loginError?.code);
    return "failed";
  }

  const { error: codeError } = await (await createClient()).auth.signInWithOtp({ email: request.email, options: { shouldCreateUser: false } });
  // 429: they asked twice within a minute, so the first code is on its way.
  if (codeError && codeError.status !== 429) {
    console.error("join code failed", codeError.code);
    return "failed";
  }
  return "sent";
}

// How many people started joining since then, finished or not. Null if it can't be read.
async function joinedSince(admin: Admin, since: string): Promise<number | null> {
  const [started, finished] = await Promise.all([
    admin.from("join_requests").select("id", { count: "exact", head: true }).gte("created_at", since),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("agrees_for_self", true).gte("created_at", since),
  ]);
  return started.error || finished.error ? null : (started.count ?? 0) + (finished.count ?? 0);
}

// Makes the account of someone who was joining. Call ONLY with the id and email of a person who
// has just typed their code. Does nothing for everyone else. False if it should have worked and didn't.
export async function finishJoining(userId: string, email: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: request, error } = await admin.from("join_requests").select("subjects, invited_by").eq("email", email).maybeSingle();
  if (error) return false;
  if (!request) return true;
  const invited = request.invited_by !== null;
  const { error: joinError } = await admin.rpc("finish_joining", {
    p_user: userId,
    p_email: email,
    p_tier: tierOnJoining(invited),
    p_subjects: (request.subjects as string[]).slice(0, subjectsOnJoining(invited)),
    p_count_referral: INVITE_REWARDS,
  });
  if (joinError) console.error("finishing joining failed", joinError.code);
  return !joinError;
}

// People who never typed their code: what they gave us goes, and so does the empty log-in.
// Runs every day by itself (/api/clean-up), and when someone joins.
export async function deleteOldRequests(): Promise<boolean> {
  const admin = createAdminClient();
  const cutoff = daysAgo(UNFINISHED_DAYS);
  const { data: old, error } = await admin.from("join_requests").select("id, user_id").lt("created_at", cutoff).limit(500);
  let worked = !error;
  for (const { id, user_id } of old ?? []) {
    if (user_id) {
      // Never delete a log-in that has an account.
      const { count, error: profileError } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("id", user_id);
      const { error: loginError } = profileError || count ? { error: profileError } : await admin.auth.admin.deleteUser(user_id);
      if (loginError) {
        worked = false;
        continue; // tomorrow's run tries again
      }
    }
    const { error: rowError } = await admin.from("join_requests").delete().eq("id", id);
    if (rowError) worked = false;
  }
  if (!worked) console.error("join requests clean-up failed");
  return worked;
}
