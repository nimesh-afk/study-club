"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { canAgreeForSelf } from "@/lib/consent";
import { INVITE_REWARDS } from "@/lib/invites/rewards";
import { isTier, subjectLimitProblem, type Tier } from "@/lib/tiers";
import { TUTORS_OPEN } from "@/lib/tutors/rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { stillBilling } from "@/lib/billing/rules";
import { cancelSubscriptionsFor } from "@/lib/billing/service";

export type InviteState = {
  message: string;
  isError: boolean;
};

const ROLES = ["student", "parent", "mentor", "admin", "tutor"] as const;
// Adults a student can be linked to. Tutors only once the admin switch is on (roadmap job B).
const LINKED_ADULTS = TUTORS_OPEN ? ["parent", "mentor", "tutor"] : ["parent", "mentor"];
type InviteRole = (typeof ROLES)[number];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(message: string): InviteState {
  return { message, isError: true };
}

// The ticked subjects. The database refuses ids that aren't real subjects.
function readSubjectIds(formData: FormData): string[] {
  return [...new Set(formData.getAll("subject_ids").map(String))].filter((id) => UUID_PATTERN.test(id));
}

// Adds a person: creates their login, their profile, any links and subjects.
// Admin only. Nothing is emailed; they log in at the site with their email.
export async function inviteMember(
  _previous: InviteState,
  formData: FormData,
): Promise<InviteState> {
  // 1. Only admins. Checked on the server every time.
  await requireRole(["admin"]);

  // 2. Read and check every field. Never trust the form.
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("display_name") ?? "").trim();
  const role = String(formData.get("role") ?? "") as InviteRole;
  const yearLevelRaw = String(formData.get("year_level") ?? "");
  const consent = formData.get("consent"); // "guardian" or "self"
  const linkIds = formData
    .getAll("link_ids")
    .map(String)
    .filter((id) => UUID_PATTERN.test(id));

  const subjectIds = readSubjectIds(formData);

  if (!EMAIL_PATTERN.test(email) || email.length > 254)
    return fail("Please enter a valid email address.");
  if (displayName.length < 1 || displayName.length > 60)
    return fail("Name must be 1 to 60 characters. A first name is enough.");
  if (!ROLES.includes(role)) return fail("Please choose a role.");
  if (role === "tutor" && !TUTORS_OPEN) return fail("Tutor accounts aren't open yet.");

  let yearLevel: number | null = null;
  if (role === "student") {
    yearLevel = Number(yearLevelRaw);
    if (!Number.isInteger(yearLevel) || yearLevel < 7 || yearLevel > 12)
      return fail("Please choose the student's year level.");
    if (consent !== "guardian" && consent !== "self") return fail("Please choose who agrees to this student using Study Club.");
    if (consent === "self" && !canAgreeForSelf(yearLevel))
      return fail("Only students of 16 or over (Years 10 to 12) can agree for themselves.");
  }

  if (role === "student" && subjectIds.length === 0)
    return fail("Please choose at least one subject.");

  // Adults keep the database's default; only a student's tier is used.
  const tier = role === "student" ? formData.get("tier") : "free";
  if (!isTier(tier)) return fail("Please choose the student's tier.");
  const tooMany = subjectLimitProblem(tier, subjectIds.length);
  if (tooMany) return fail(tooMany);

  const admin = createAdminClient();

  // 3. Check the people we're linking to exist and have the right role.
  //    Students link to parents/mentors; parents/mentors link to students.
  let links: { student_id: string; linked_user_id: string; relationship: "parent" | "mentor" | "tutor" }[] = [];
  if (linkIds.length > 0) {
    if (role === "admin") return fail("Admins aren't linked to students.");
    const wantRoles = role === "student" ? LINKED_ADULTS : ["student"];
    const { data: targets, error } = await admin
      .from("profiles")
      .select("id, role")
      .in("id", linkIds);
    if (error) return fail("Couldn't check the people to link. Please try again.");
    if (!targets || targets.length !== linkIds.length || targets.some((t) => !wantRoles.includes(t.role)))
      return fail("One of the selected people can't be linked like that.");
    // Filled in below once we know the new person's id.
    links = targets.map((t) => ({
      student_id: t.id,
      linked_user_id: t.id,
      relationship: (role === "student" ? t.role : role) as "parent" | "mentor" | "tutor",
    }));
  }

  // 4. Create the login (no email is sent; they're already "confirmed").
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
  });
  if (createError || !created.user) {
    const taken = createError?.message?.toLowerCase().includes("already");
    return fail(
      taken
        ? "Someone with that email is already a member."
        : "Couldn't create the login. Please try again.",
    );
  }
  const newId = created.user.id;

  // 5. Create the profile. If anything fails, remove the login again so we
  //    never leave a half-made account behind.
  const { error: profileError } = await admin.from("profiles").insert({
    id: newId,
    role,
    display_name: displayName,
    year_level: yearLevel,
    tier,
    exam_questions: role === "student" && formData.get("exam_questions") === "yes",
    guardian_consent_at: role === "student" && consent === "guardian" ? new Date().toISOString() : null,
    agrees_for_self: role === "student" && consent === "self",
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(newId);
    return fail("Couldn't save their details. Nothing was created; please try again.");
  }

  // 6. Create the links.
  if (links.length > 0) {
    const rows = links.map((l) =>
      role === "student"
        ? { student_id: newId, linked_user_id: l.linked_user_id, relationship: l.relationship }
        : { student_id: l.student_id, linked_user_id: newId, relationship: l.relationship },
    );
    const { error: linkError } = await admin.from("student_links").insert(rows);
    if (linkError) {
      await admin.auth.admin.deleteUser(newId); // profile is removed with it
      return fail("Couldn't link them. Nothing was created; please try again.");
    }
  }

  // 7. Enrol a student in their subjects.
  if (role === "student") {
    const { error: subjectError } = await admin
      .from("student_subjects")
      .insert(subjectIds.map((id) => ({ student_id: newId, subject_id: id })));
    if (subjectError) {
      await admin.auth.admin.deleteUser(newId); // profile and links are removed with it
      return fail("Couldn't enrol them in those subjects. Nothing was created; please try again.");
    }
  }

  revalidatePath("/mentor/people");
  return {
    message: `${displayName} has been added. They can now log in at the Study Club website with ${email}.`,
    isError: false,
  };
}

// Changes which subjects a student is enrolled in. Admin only. Their progress
// in a subject that's taken away is kept, just not shown.
export async function updateSubjects(_previous: InviteState, formData: FormData): Promise<InviteState> {
  await requireRole(["admin"]);
  const studentId = String(formData.get("student_id") ?? "");
  const wanted = readSubjectIds(formData);
  if (!UUID_PATTERN.test(studentId)) return fail("Student not found.");

  const admin = createAdminClient();
  const { data: student } = await admin.from("profiles").select("role, tier").eq("id", studentId).maybeSingle();
  if (student?.role !== "student") return fail("Student not found.");
  const tooMany = subjectLimitProblem(student.tier as Tier, wanted.length);
  if (tooMany) return fail(tooMany);

  // Add first, then remove, so a failure never leaves them with nothing.
  if (wanted.length > 0) {
    const { error } = await admin.from("student_subjects").upsert(
      wanted.map((id) => ({ student_id: studentId, subject_id: id })),
      { onConflict: "student_id,subject_id", ignoreDuplicates: true },
    );
    if (error) return fail("Couldn't save their subjects. Please try again.");
  }
  let removal = admin.from("student_subjects").delete().eq("student_id", studentId);
  if (wanted.length > 0) removal = removal.not("subject_id", "in", `(${wanted.join(",")})`);
  const { error } = await removal;
  if (error) return fail("Couldn't save their subjects. Please try again.");

  revalidatePath("/mentor/people");
  return { message: "Subjects saved.", isError: false };
}

// Changes which parents and mentors are linked to a student. Admin only. A link is the
// only way to see a student, so taking one away ends that person's access at once.
export async function updateLinks(_previous: InviteState, formData: FormData): Promise<InviteState> {
  await requireRole(["admin"]);
  const studentId = String(formData.get("student_id") ?? "");
  const wanted = [...new Set(formData.getAll("link_ids").map(String))].filter((id) => UUID_PATTERN.test(id));
  if (!UUID_PATTERN.test(studentId)) return fail("Student not found.");

  const admin = createAdminClient();
  const { data: people, error: readError } = await admin
    .from("profiles")
    .select("id, role")
    .in("id", [studentId, ...wanted]);
  if (readError) return fail("Couldn't check those people. Please try again.");
  if (people.find((p) => p.id === studentId)?.role !== "student") return fail("Student not found.");
  const adults = people.filter((p) => LINKED_ADULTS.includes(p.role));
  if (adults.length !== wanted.length) return fail("One of the selected people can't be linked to a student.");
  // Unlinked, a paying parent couldn't reach the page to cancel.
  const { data: paying, error: payingError } = await admin.from("subscriptions").select("payer_id, status").eq("student_id", studentId);
  if (payingError) return fail("Couldn't check their plan. Please try again.");
  if (paying.some((s) => stillBilling(s.status) && s.payer_id && s.payer_id !== studentId && !wanted.includes(s.payer_id)))
    return fail("That parent pays for this student's Premium. They need to cancel it before they're unlinked.");

  // Remove first: if something fails, nobody keeps access they should have lost.
  let removal = admin.from("student_links").delete().eq("student_id", studentId);
  if (wanted.length > 0) removal = removal.not("linked_user_id", "in", `(${wanted.join(",")})`);
  const { error: removeError } = await removal;
  if (removeError) return fail("Couldn't save. Please try again.");
  if (adults.length > 0) {
    const { error } = await admin.from("student_links").upsert(
      adults.map((p) => ({ student_id: studentId, linked_user_id: p.id, relationship: p.role })),
      { onConflict: "student_id,linked_user_id", ignoreDuplicates: true },
    );
    if (error) return fail("Couldn't add the new links. Please try again.");
  }

  revalidatePath("/mentor/people");
  return { message: "Saved.", isError: false };
}

// Changes what a student's account includes. Admin only. Nothing they've done is lost.
export async function updateTier(_previous: InviteState, formData: FormData): Promise<InviteState> {
  await requireRole(["admin"]);
  const studentId = String(formData.get("student_id") ?? "");
  const tier = formData.get("tier");
  if (!UUID_PATTERN.test(studentId) || !isTier(tier)) return fail("Please choose a tier.");

  const admin = createAdminClient();
  const { count, error: countError } = await admin
    .from("student_subjects")
    .select("subject_id", { count: "exact", head: true })
    .eq("student_id", studentId);
  if (countError) return fail("Couldn't check their subjects. Please try again.");
  // The admin chooses which subject stays, not the app.
  if (subjectLimitProblem(tier, count ?? 0)) return fail("They have too many subjects for that tier. Take some away first.");

  const { data, error } = await admin
    .from("profiles")
    .update({ tier })
    .eq("id", studentId)
    .eq("role", "student")
    .select("id");
  if (error || data.length === 0) return fail("Couldn't save the tier. Please try again.");
  // The admin's choice replaces any Premium days from inviting, so they don't end it later.
  const { error: daysError } = await admin.from("reward_days").delete().eq("student_id", studentId);
  if (daysError) return fail("The tier is saved, but their invite days weren't cleared. Please save it again.");

  revalidatePath("/mentor/people");
  return { message: "Tier saved.", isError: false };
}

// Deletes a student's or parent's account and everything about them, for good. Admin only.
// The database removes their rows with the log-in; AI costs stay, without their id.
export async function deletePerson(_previous: InviteState, formData: FormData): Promise<InviteState> {
  await requireRole(["admin"]);
  const id = String(formData.get("person_id") ?? "");
  const typed = String(formData.get("confirm_name") ?? "").trim();
  if (!UUID_PATTERN.test(id)) return fail("Person not found.");

  const admin = createAdminClient();
  const { data: person } = await admin.from("profiles").select("role, display_name").eq("id", id).maybeSingle();
  // Mentors and admins aren't deleted here: unlink a mentor from their students instead.
  if (!person || (person.role !== "student" && person.role !== "parent")) return fail("Person not found.");
  if (typed !== person.display_name.trim()) return fail("The name doesn't match. Nothing was deleted.");

  if (person.role === "student") {
    const { count, error } = await admin
      .from("safety_flags")
      .select("id", { count: "exact", head: true })
      .eq("student_id", id)
      .is("reviewed_at", null);
    if (error) return fail("Couldn't check for safety alerts. Nothing was deleted; please try again.");
    if (count) return fail("Follow up their safety alert on the mentor page first. Nothing was deleted.");
  }
  // Stop the payments before anything goes, so nobody is charged for a deleted account:
  // a student's own Premium, or every Premium a parent pays for.
  try {
    await cancelSubscriptionsFor(admin, id);
  } catch {
    return fail("Couldn't stop the payments for this account. Nothing was deleted; please try again.");
  }
  if (person.role === "student") {
    // Photos first: once the log-in is gone, nothing says whose they were.
    if (!(await deleteNotesPhotos(admin, id))) return fail("Couldn't delete their notes photos. The account is still here; please try again.");
  }

  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) return fail("Couldn't delete the account. Please try again.");
  revalidatePath("/mentor/people");
  return { message: "Deleted.", isError: false };
}

// Every photo in the student's folder, including any left behind by an upload that stopped halfway.
async function deleteNotesPhotos(admin: ReturnType<typeof createAdminClient>, studentId: string): Promise<boolean> {
  const bucket = admin.storage.from("notes");
  for (let round = 0; round < 50; round++) {
    const { data: files, error } = await bucket.list(studentId, { limit: 100 });
    if (error) return false;
    if (files.length === 0) return true;
    const { error: removeError } = await bucket.remove(files.map((f) => `${studentId}/${f.name}`));
    if (removeError) return false;
  }
  return false;
}

// The parent changed their mind: closes the request and keeps the account. Admin only.
export async function closeDeletionRequest(formData: FormData): Promise<void> {
  await requireRole(["admin"]);
  const studentId = String(formData.get("student_id") ?? "");
  if (!UUID_PATTERN.test(studentId)) return;
  await createAdminClient().from("deletion_requests").delete().eq("student_id", studentId);
  revalidatePath("/mentor/people");
}

// Whether a student may be shown VCAA past exam questions. Admin only.
export async function updateExamQuestions(_previous: InviteState, formData: FormData): Promise<InviteState> {
  await requireRole(["admin"]);
  const studentId = String(formData.get("student_id") ?? "");
  const allowed = formData.get("exam_questions") === "yes";
  if (!UUID_PATTERN.test(studentId)) return fail("Student not found.");

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .update({ exam_questions: allowed })
    .eq("id", studentId)
    .eq("role", "student")
    .select("id");
  if (error || data.length === 0) return fail("Couldn't save that. Please try again.");
  // A quiz they've started but not sent may hold past exam questions: the next one won't.
  if (!allowed) {
    const { error: quizError } = await admin.from("checkpoint_attempts").delete().eq("student_id", studentId).eq("status", "open");
    if (quizError) return fail("Saved, but an unfinished quiz may still show past exam questions. Please save again.");
  }
  revalidatePath("/mentor/people");
  return { message: "Saved.", isError: false };
}

// Says yes or no to a friend who asked to join with a student's link. Admin only.
// Yes makes their account: Premium, our own questions only, and they still agree for
// themselves at their first log-in. Either way the request is deleted.
export async function answerJoinRequest(_previous: InviteState, formData: FormData): Promise<InviteState> {
  await requireRole(["admin"]);
  const id = String(formData.get("id") ?? "");
  const answer = formData.get("answer");
  if (!UUID_PATTERN.test(id) || (answer !== "yes" && answer !== "no")) return fail("Please try again.");

  const admin = createAdminClient();
  const { data: request } = await admin.from("join_requests").select("*").eq("id", id).maybeSingle();
  if (!request) return fail("That request has already been answered.");
  const remove = () => admin.from("join_requests").delete().eq("id", id);

  if (answer === "no") {
    const { error } = await remove();
    if (error) return fail("Couldn't save that. Please try again.");
    revalidatePath("/mentor/people");
    return { message: `${request.display_name} wasn't added, and their details are deleted. We don't tell them.`, isError: false };
  }

  const { data: subjects } = await admin.from("subjects").select("id").in("code", request.subjects);
  if (!subjects?.length) return fail("Couldn't find their subjects. Please try again.");
  const { data: created, error: createError } = await admin.auth.admin.createUser({ email: request.email, email_confirm: true });
  if (createError || !created.user) {
    if (!createError?.message?.toLowerCase().includes("already")) return fail("Couldn't create the login. Please try again.");
    await remove();
    revalidatePath("/mentor/people");
    return fail(`${request.display_name} is already a member, so the request is deleted.`);
  }

  // If anything fails, remove the login again so we never leave a half-made account.
  const newId = created.user.id;
  const { error: profileError } = await admin.from("profiles").insert({
    id: newId,
    role: "student",
    display_name: request.display_name,
    year_level: request.year_level,
    tier: "premium",
    agrees_for_self: true,
  });
  const { error: subjectError } = profileError
    ? { error: profileError }
    : await admin.from("student_subjects").insert(subjects.map((s) => ({ student_id: newId, subject_id: s.id })));
  if (subjectError) {
    await admin.auth.admin.deleteUser(newId);
    return fail("Couldn't set up their account. Nothing was created; please try again.");
  }
  // For the invite rewards. If it fails they're still in, and the admin is told.
  const { error: referralError } = INVITE_REWARDS
    ? await admin.from("referrals").insert({ inviter_id: request.invited_by, friend_id: newId })
    : { error: null };
  await remove();
  revalidatePath("/mentor/people");
  if (referralError) return fail(`${request.display_name} is in, but who invited them didn't save, so neither gets the invite reward. They stay on Premium.`);
  return { message: `${request.display_name} is in. Tell them, or the friend who invited them, to log in with ${request.email}.`, isError: false };
}
