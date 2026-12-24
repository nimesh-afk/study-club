"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { COVERED } from "@/lib/billing/rules";
import { saveSubjects } from "@/lib/billing/subjects";
import { rewardDaysEnd } from "@/lib/invites/rewards-service";
import { createAdminClient } from "@/lib/supabase/admin";

// Which subjects a student studies while they have every subject from an invite.
export async function chooseMySubjects(_previous: string, formData: FormData): Promise<string> {
  const profile = await requireRole(["student"]);
  const admin = createAdminClient();
  if (profile.tier !== "premium" || !(await rewardDaysEnd(admin, profile.id))) return "That isn't part of your account right now.";
  const { data: covered } = await admin.from("subjects").select("id").in("code", COVERED);
  const choices = (covered ?? []).map((s) => s.id as string);
  const wanted = [...new Set(formData.getAll("subject_ids").map(String))].filter((id) => choices.includes(id));
  if (wanted.length === 0) return "Choose at least one subject.";
  const saved = await saveSubjects(admin, profile.id, wanted, choices);
  revalidatePath("/", "layout");
  return saved ? "Saved." : "Something went wrong. Please check the subjects below and try again.";
}
